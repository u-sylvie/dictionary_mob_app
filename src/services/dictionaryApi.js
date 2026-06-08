import axios from 'axios';

const BASE_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en';

export function normalizeSearchTerm(value) {
  const normalized = String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

  const parts = normalized.split(' ');
  if (parts.length > 1 && parts.every((part) => /^[a-z]$/i.test(part))) {
    return parts.join('');
  }

  return normalized;
}

export function validateSearchTerm(value) {
  const word = normalizeSearchTerm(value);

  if (!word) {
    return 'Please enter a word before searching.';
  }

  if (word.length > 60) {
    return 'Please enter a shorter word or phrase.';
  }

  if (!/^[a-z][a-z '-]*$/i.test(word)) {
    return 'Use English letters only. Apostrophes and hyphens are allowed.';
  }

  return '';
}

export async function fetchDictionaryEntry(rawWord) {
  const validationMessage = validateSearchTerm(rawWord);

  if (validationMessage) {
    throw {
      type: 'validation',
      message: validationMessage,
    };
  }

  const word = normalizeSearchTerm(rawWord);
  const url = `${BASE_URL}/${encodeURIComponent(word)}`;

  try {
    const response = await axios.get(url, {
      timeout: 12000,
      validateStatus: (status) => status >= 200 && status < 500,
    });

    if (response.status === 404) {
      throw {
        type: 'not-found',
        message: `No dictionary result was found for "${word}". Please try another word.`,
      };
    }

    if (response.status < 200 || response.status >= 300) {
      throw {
        type: 'api',
        message: 'The dictionary service could not complete this search.',
      };
    }

    if (!Array.isArray(response.data) || response.data.length === 0) {
      throw {
        type: 'malformed',
        message: 'Unable to display this word. The dictionary service returned an empty result.',
      };
    }

    return response.data;
  } catch (error) {
    if (error?.type) {
      throw error;
    }

    if (error?.code === 'ECONNABORTED') {
      throw {
        type: 'network',
        message: 'The request timed out. Please check your internet connection and retry.',
      };
    }

    if (!error?.response) {
      throw {
        type: 'network',
        message: 'Something went wrong. Check your internet connection.',
      };
    }

    throw {
      type: 'api',
      message: 'Something went wrong while searching. Please try again.',
    };
  }
}

/**
 * Detects dialect (UK / US / null) from an audio URL.
 * The Free Dictionary API embeds the dialect in the filename:
 *   book-uk.mp3  →  'UK'
 *   book-us.mp3  →  'US'
 */
function detectDialect(audioUrl) {
  if (!audioUrl) return null;
  const lower = audioUrl.toLowerCase();
  
  // Match patterns like: -uk.mp3, _us.mp3, -au.mp3
  const match = lower.match(/[-_]([a-z]{2})\.(?:mp3|wav|ogg|m4a)/i);
  if (match && match[1]) {
    return match[1].toUpperCase(); // Returns 'UK', 'US', 'AU', etc.
  }
  
  return null;
}

/**
 * Returns ALL pronunciation entries from phonetics arrays.
 * Each entry: { id, text, audio, dialect }
 * - text   : IPA string e.g. "/liːd/" — may be empty
 * - audio  : URL string — may be empty (text-only variant)
 * - dialect: 'UK' | 'US' | null
 *
 * For words like "lead", this returns BOTH /liːd/ and /lɛd/.
 * For words like "book", this returns a UK entry and a US entry.
 */
export function extractPronunciations(entries) {
  if (!Array.isArray(entries)) {
    return [];
  }

  const allPhonetics = [];

  entries.forEach((entry, entryIndex) => {
    const phonetics = Array.isArray(entry?.phonetics) ? entry.phonetics : [];

    // Top-level phonetic text on the entry object
    const entryPhoneticText =
      typeof entry?.phonetic === 'string' ? entry.phonetic.trim() : '';

    phonetics.forEach((phonetic, phoneticIndex) => {
      const audio =
        typeof phonetic?.audio === 'string' ? phonetic.audio.trim() : '';
      const text =
        typeof phonetic?.text === 'string'
          ? phonetic.text.trim()
          : entryPhoneticText;

      if (!text && !audio) {
        return;
      }

      allPhonetics.push({
        id: `${entryIndex}-${phoneticIndex}`,
        text: text || '',
        audio,
        dialect: detectDialect(audio),
      });
    });
  });

  const pronunciations = [];
  const seenAudio = new Set();
  const seenText = new Set();

  // If the word has at least one audio option, we will hide the "No audio" rows to reduce clutter
  const hasAnyAudio = allPhonetics.some((p) => p.audio);

  for (const p of allPhonetics) {
    if (p.audio) {
      // Deduplicate audio URLs
      if (!seenAudio.has(p.audio)) {
        seenAudio.add(p.audio);
        seenText.add(p.text);
        pronunciations.push(p);
      }
    } else {
      // Text-only entry
      // If we have audio elsewhere, skip text-only to remove the "No audio" clutter
      if (hasAnyAudio) continue;

      // If the word has no audio at all, show the text entries but deduplicate them
      if (!seenText.has(p.text)) {
        seenText.add(p.text);
        pronunciations.push(p);
      }
    }
  }

  return pronunciations;
}

/**
 * Returns only the audio URLs (for backward-compat use).
 */
export function extractAudioUrls(entries) {
  return extractPronunciations(entries)
    .filter((p) => p.audio)
    .map((p) => p.audio);
}
