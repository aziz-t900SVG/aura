import { useRef, useState } from 'react';
import { useCamera } from '../hooks/useCamera.js';
import { CameraIcon, ImageIcon, SendIcon, StopIcon, TrashIcon } from './Icons.jsx';

const MAX_BYTES = 6_000_000;

export default function VisionPanel({ onAsk, status, aiConfigured }) {
  const camera = useCamera();
  const [question, setQuestion] = useState('');
  const [localError, setLocalError] = useState(null);
  const fileRef = useRef(null);
  const busy = status === 'thinking';

  const ask = () => {
    const prompt = question.trim() || 'Describe what you see in this image and point out anything notable.';
    if (!camera.frame) {
      setLocalError('Capture a frame or upload an image first.');
      return;
    }
    setLocalError(null);
    onAsk(prompt, camera.frame);
    setQuestion('');
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) {
      setLocalError('Use a PNG, JPEG or WebP image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError(`That image is ${(file.size / 1e6).toFixed(1)} MB. Keep it under 6 MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      // Downscale before sending: big frames are slow (and pricier) on vision models.
      const image = new Image();
      image.onload = () => {
        const maxEdge = 900;
        const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        setLocalError(null);
        camera.setFrame(canvas.toDataURL('image/jpeg', 0.8));
      };
      image.onerror = () => setLocalError('That image could not be read.');
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="vision">
      <div className="viewport">
        {camera.state === 'live' ? (
          <video ref={camera.videoRef} playsInline muted autoPlay />
        ) : camera.frame ? (
          <img src={camera.frame} alt="Captured frame" />
        ) : (
          <div className="viewport__placeholder">
            <CameraIcon width={30} height={30} />
            <span>Camera preview appears here. Nothing is captured until you press Capture.</span>
          </div>
        )}
        {camera.state === 'live' ? (
          <>
            <span className="viewport__corner viewport__corner--tl" />
            <span className="viewport__corner viewport__corner--tr" />
            <span className="viewport__corner viewport__corner--bl" />
            <span className="viewport__corner viewport__corner--br" />
          </>
        ) : null}
      </div>

      {camera.error || localError ? (
        <div className="note note--error"><span>{localError || camera.error}</span></div>
      ) : null}

      <div className="row">
        {camera.state === 'live' ? (
          <>
            <button type="button" className="btn btn--primary" onClick={camera.capture}>
              <CameraIcon /> Capture frame
            </button>
            <button type="button" className="btn" onClick={camera.stop}>Turn camera off</button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => { camera.setFrame(null); camera.start(); }}
            disabled={camera.state === 'starting'}
          >
            <CameraIcon /> {camera.state === 'starting' ? 'Opening camera…' : 'Enable camera'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          <ImageIcon /> Upload image
        </button>
        {camera.frame ? (
          <button type="button" className="btn btn--danger" onClick={() => camera.setFrame(null)}>
            <TrashIcon /> Discard frame
          </button>
        ) : null}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} hidden />
      </div>

      <label style={{ display: 'block', fontSize: 12.5, color: 'var(--text-dim)' }} htmlFor="vision-question">
        Ask about the frame
      </label>
      <textarea
        id="vision-question"
        className="scratch"
        style={{ fontFamily: 'var(--font-body)', fontSize: 14, minHeight: 76 }}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder="What is on the desk? / Read this label / What is wrong in this circuit?"
        maxLength={1000}
      />

      <div className="row">
        <button type="button" className="btn btn--primary" onClick={ask} disabled={!camera.frame || busy}>
          {busy ? <StopIcon /> : <SendIcon />}
          {busy ? 'Analysing…' : 'Ask AURA about this frame'}
        </button>
        <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
          The frame is sent once for this answer and is not stored on the server.
        </span>
      </div>

      <div className="note note--info">
        <span>
          <strong>Privacy.</strong> The camera opens only when you press Enable camera, and it turns off the moment you
          capture. Frames stay in this tab's memory and are dropped when the page reloads.
          {aiConfigured ? '' : ' Vision replies need the server API key.'}
        </span>
      </div>
    </div>
  );
}
