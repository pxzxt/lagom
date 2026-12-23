# Lagom

Swedish, Russian and French from English — each language kept apart, with its own progress. Content lives in `content/<sv|ru|fr>/`; `node content/build-content.mjs <lang>` checks every sentence.

Learn to read and write Swedish from English, offline on iPad. 947 words (the A1 core), 86 themes, 18 illustrated graded stories, 20 grammar notes; 35 new words a day in rounds of 10, plus free practice.

- Words in frequency order, each met inside a sentence where every other word is known.
- Guess first (pretesting), then retrieval in varied forms: meaning, picture, missing word, word order, whole sentence.
- Spaced repetition (FSRS); fewer new words when reviews pile up.
- Line drawings for ~90 concrete words (dual coding) and a scene for every story.
- Short explicit grammar notes, each shown once before the first word that needs it.
- Path screen: skip a theme or a whole step after a quick check, or pick the next theme.
- Graded stories (95–100 % known words), natural Swedish voice recorded at build time.
- Progress stays on the device (IndexedDB), with backup to a file.

Word ids are their position in `content/words.txt`: only ever add words at the end, never reorder or delete, or saved progress points at the wrong words.

Content lives in `content/words.txt` and `content/stories.txt`; `npm run build` checks every sentence and builds the app.

## Credits

- Russian stress marks: OpenRussian dictionary by Badestrand (CC BY-SA 4.0), https://github.com/Badestrand/russian-dictionary — compiled into `data/ru_stress.tsv.gz` by `tools/make-ru-stress.py`.
- Word frequencies: FrequencyWords by Hermit Dave (CC BY-SA 4.0).
- Voices: Piper (sv_SE-nst, ru_RU-irina, fr_FR-siwis).
