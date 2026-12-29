// Tâche 15 : Tova, le guide, qui parle dans les propositions, les nouveautés et les fins de séance.
import { useState } from 'preact/hooks';
import { say, GUIDE_NAME } from './guide.js';

// Dessin original au trait (même grille et même trait que src/icons.jsx) : un galet, deux yeux, un sourire, une pousse.
export function TovaFace({ size = 40 }) {
  return (
    <svg class="gd-face" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 15.4c-.3-3.4 3.4-5.9 8.9-6 5.6-.1 9.4 2.1 9.1 5.6-.2 3.3-4 5.1-9 5.1-4.8 0-8.7-1.6-9-4.7z" />
      <path d="M12 9.4c0-1.7.7-3 2.1-3.9M12.6 7.3c-1.2-.6-2.4-.4-3.1.3" />
      <circle cx="9.4" cy="13.9" r=".55" fill="currentColor" stroke="none" />
      <circle cx="14.6" cy="13.9" r=".55" fill="currentColor" stroke="none" />
      <path d="M10.4 16.4c.9.7 2.3.7 3.2 0" />
    </svg>
  );
}

// Une bulle : la réplique est tirée une fois, à l'affichage.
export function GuideSays({ sit, mini = false }) {
  const [line] = useState(() => say(sit));
  if (mini) return <p class="gd-mini"><TovaFace size={20} /><span><strong>{GUIDE_NAME}</strong> {line}</span></p>;
  return (
    <div class="gd" data-sit={sit}>
      <span class="gd-av"><TovaFace /></span>
      <p class="gd-bubble"><strong>{GUIDE_NAME}</strong><span>{line}</span></p>
    </div>
  );
}
