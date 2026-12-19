# Lagom

Learn to read and write Swedish from English, offline on iPad.

- Words in frequency order, each met inside a sentence where every other word is known.
- Spaced repetition (FSRS) and typing words from memory.
- Graded stories (95–98 % known words), optional listening with the iPad's Swedish voice.
- Progress stays on the device (IndexedDB), with backup to a file.

Content lives in `content/words.txt` and `content/stories.txt`; `npm run build` checks every sentence and builds the app.
