// Capture in memory, then resample to fixed mono 16 kHz PCM for the server.
export async function record(done: (audio?: ArrayBuffer) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    let timer: number;
    const stop = () => {
      clearTimeout(timer);
      if (recorder.state !== "inactive") recorder.stop();
      release();
    };
    recorder.onerror = stop;
    recorder.onstop = async () => {
      release();
      clearTimeout(timer);
      try {
        const ctx = new OfflineAudioContext(1, 1, 16000);
        const decoded = await ctx.decodeAudioData(
          await new Blob(chunks).arrayBuffer(),
        );
        const floats = decoded.getChannelData(0).subarray(0, 480000);
        const pcm = new Int16Array(floats.length);
        floats.forEach(
          (v, i) => (pcm[i] = Math.round(Math.min(1, Math.max(-1, v)) * 32767)),
        );
        done(pcm.buffer);
      } catch {
        done();
      }
    };
    recorder.start();
    timer = window.setTimeout(stop, 30000);
    return stop;
  } catch (e) {
    release();
    throw e;
  }
}
