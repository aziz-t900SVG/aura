import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Camera access with explicit permission. The stream is stopped whenever the
 * panel is closed or a frame is captured, so nothing stays live in the
 * background and no frames are written to storage.
 */
export function useCamera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [state, setState] = useState('idle'); // idle | starting | live | denied | error
  const [error, setError] = useState(null);
  const [frame, setFrame] = useState(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setState('idle');
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser does not expose a camera to web pages.');
      setState('error');
      return false;
    }
    setState('starting');
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setState('live');
      return true;
    } catch (caught) {
      if (caught?.name === 'NotAllowedError') {
        setError('Camera permission was blocked. Allow it in the browser site settings to use vision.');
        setState('denied');
      } else if (caught?.name === 'NotFoundError') {
        setError('No camera was found on this device.');
        setState('error');
      } else {
        setError('The camera could not be started.');
        setState('error');
      }
      return false;
    }
  }, []);

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    // Free vision tiers are slow with large frames: cap the long edge.
    const maxWidth = 900;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setFrame(dataUrl);
    stop();
    return dataUrl;
  }, [stop]);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  return { videoRef, state, error, frame, setFrame, start, stop, capture };
}
