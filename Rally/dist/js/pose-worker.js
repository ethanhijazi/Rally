// Runs the body model on its own thread, so tracking and the game never slow each other down.
// Classic (not module) worker on purpose: MediaPipe loads its engine with importScripts.
const SETUPS = [
  { name: 'Full, graphics chip', model: 'pose-full.task', delegate: 'GPU' },
  { name: 'Full, processor', model: 'pose-full.task', delegate: 'CPU' },
  { name: 'Lite, processor', model: 'pose-lite.task', delegate: 'CPU' },
]
const TOO_SLOW = 26 // ms per picture. Beyond this a lighter setup tracks better than an accurate one.
const WARMUP = 8, SAMPLES = 12

let root, vision, model, at = 0, runs = 0, costs = [], settled = false

async function load(from) {
  const { FilesetResolver, PoseLandmarker } = await import(root + 'vision_bundle.mjs')
  vision ||= await FilesetResolver.forVisionTasks(root + 'wasm')
  for (at = from; at < SETUPS.length; at++) {
    try {
      const next = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: root + SETUPS[at].model, delegate: SETUPS[at].delegate },
        canvas: new OffscreenCanvas(1, 1), runningMode: 'VIDEO', numPoses: 1,
      })
      model?.close()
      model = next
      runs = 0; costs = []; settled = at === SETUPS.length - 1
      return
    } catch (e) { if (at === SETUPS.length - 1) throw e }
  }
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'start') {
      root = data.root
      if (!model) await load(data.from)
      return postMessage({ type: 'ready', setup: SETUPS[at].name })
    }
    const began = performance.now()
    let points = null, failed = false
    try { points = model.detectForVideo(data.picture, data.time).landmarks[0] || null }
    catch { failed = true }
    data.picture.close()
    const cost = performance.now() - began
    // The first pictures are always slow, so judge speed after a warm-up and only with someone in view.
    // A hopelessly slow setup is dropped without waiting for that.
    if ((points || cost > TOO_SLOW * 3) && !settled && ++runs > WARMUP) costs.push(cost)
    if (failed && at === SETUPS.length - 1) throw new Error('Tracking failed')
    if (failed) await load(at + 1)
    else if (costs.length >= SAMPLES) {
      settled = true
      if (costs.sort((a, b) => a - b)[SAMPLES >> 1] > TOO_SLOW) await load(at + 1)
    }
    postMessage({ type: 'pose', points, time: data.time, cost, setup: SETUPS[at].name })
  } catch (e) { postMessage({ type: 'error', message: String(e?.message || e) }) }
}
