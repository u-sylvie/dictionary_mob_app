# LexiTech Dictionary App — Technical Documentation

> Use this document to generate your Data Flow Diagram, Architecture Diagram, and Endpoint Reference for your project submission.

---

## A. App Architecture

```
┌─────────────────────────────────────────────────────┐
│                     USER DEVICE                     │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │         React Native UI Layer               │   │
│  │                                             │   │
│  │  ┌──────────────┐  ┌────────────────────┐  │   │
│  │  │  SearchBar   │  │  DictionaryScreen  │  │   │
│  │  │ (+Suggest)   │  │                    │  │   │
│  │  └──────────────┘  └────────────────────┘  │   │
│  │  ┌──────────────┐  ┌────────────────────┐  │   │
│  │  │ MeaningCard  │  │   SettingsScreen   │  │   │
│  │  └──────────────┘  └────────────────────┘  │   │
│  │  ┌──────────────┐  ┌────────────────────┐  │   │
│  │  │ HistoryDrawer│  │   ThemeContext     │  │   │
│  │  └──────────────┘  └────────────────────┘  │   │
│  └─────────────────────────────────────────────┘   │
│                        │                           │
│                        ▼                           │
│  ┌─────────────────────────────────────────────┐   │
│  │      Service Layer (dictionaryApi.js)        │   │
│  │  • validateSearchTerm()                      │   │
│  │  • normalizeSearchTerm()                     │   │
│  │  • fetchDictionaryEntry()  ← uses axios      │   │
│  │  • extractPronunciations()                   │   │
│  └─────────────────────────────────────────────┘   │
│                        │                           │
│  ┌─────────────────────────────────────────────┐   │
│  │   Local Storage (AsyncStorage)               │   │
│  │  @dictionary_history : Array of words        │   │
│  │  @dictionary_theme   : 'light' | 'dark'      │   │
│  └─────────────────────────────────────────────┘   │
└───────────────────────┬─────────────────────────────┘
                        │  HTTPS GET
                        ▼
         ┌──────────────────────────────┐
         │    Free Dictionary API       │
         │  api.dictionaryapi.dev       │
         └──────────────────────────────┘
                        │
                        ▼
            JSON Response (Array)
                        │
                        ▼
         ┌──────────────────────────────┐
         │   Word Details Display       │
         │  • phonetics / IPA           │
         │  • audio URLs (expo-av)      │
         │  • meanings & definitions    │
         │  • examples & synonyms       │
         └──────────────────────────────┘
```

---

## B. Data Flow Diagram (DFD) — Level 1

```
 ┌──────────┐
 │   USER   │
 └────┬─────┘
      │ enters word
      ▼
 ┌────────────────────────┐
 │   Input Validation     │  ─── FAIL ──► "Please enter a word"
 │  validateSearchTerm()  │              "English letters only"
 └────────────┬───────────┘              "Word too long"
              │ PASS
              ▼
 ┌────────────────────────┐
 │  API Request           │
 │  axios.get(url)        │  ─── TIMEOUT ──► "Check internet connection"
 │  timeout: 12 000 ms    │  ─── NO NET  ──► "Unable to reach service"
 └────────────┬───────────┘
              │
              ▼
 ┌────────────────────────┐
 │  Response Handler      │
 │                        │  ─── 404 ──► "No result found for word"
 │  status === 200?        │  ─── 5xx ──► "Dictionary service error"
 │  Array.isArray(data)?  │  ─── empty ──► "Unable to display word"
 └────────────┬───────────┘
              │ SUCCESS
              ▼
 ┌────────────────────────┐
 │  State Update          │
 │  setEntries(data)      │
 │  setSearchTerm('')     │  ← clears search bar
 │  addToHistory(word)    │  ← saves to AsyncStorage
 └────────────┬───────────┘
              │
              ▼
 ┌────────────────────────┐
 │  Display Results       │
 │  • Word + IPA text     │
 │  • Audio buttons       │
 │  • Meanings/Defs       │
 │  • Examples            │
 └────────────────────────┘

 User taps audio button:
 ┌────────────────────────┐
 │  Audio Playback        │
 │  expo-av               │  ─── ERROR ──► "Audio unavailable"
 │  Audio.Sound.createAsync│
 └────────────────────────┘
```

---

## C. Folder Structure

```
dictionary-app/
│
├── App.js                          ← Entry point, AsyncStorage, navigation
├── index.js                        ← Expo AppEntry
├── package.json
├── babel.config.js
├── app.json
│
├── docs/
│   └── ARCHITECTURE.md             ← This file
│
└── src/
    │
    ├── navigation/
    │   └── DrawerNavigator.js      ← Drawer + Screen wiring (Dictionary & Settings)
    │
    ├── theme/
    │   ├── ThemeContext.js         ← Provides theme values and toggle method
    │   └── colors.js               ← Light and Dark palette definitions
    │
    ├── screens/
    │   ├── DictionaryScreen.js     ← Main search screen (all state)
    │   └── SettingsScreen.js       ← Dark mode toggle screen
    │
    ├── components/
    │   ├── SearchBar.js            ← Text input + search button
    │   ├── AudioButton.js          ← Play/pause/stop pronunciation
    │   ├── MeaningCard.js          ← Part of speech + definitions
    │   ├── DefinitionItem.js       ← Single definition row
    │   ├── HistoryDrawer.js        ← Drawer content with word history
    │   ├── ErrorMessage.js         ← Error display + retry
    │   ├── LoadingSpinner.js       ← Activity indicator
    │   └── EmptyState.js           ← No-result placeholder
    │
    └── services/
        └── dictionaryApi.js        ← axios calls + validation + helpers
```

---

## D. API Endpoint Reference

### Base URL
```
https://api.dictionaryapi.dev/api/v2/entries/en
```

### Endpoint

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/api/v2/entries/en/{word}` | Fetch all dictionary entries for `{word}` |

### Example Request
```
GET https://api.dictionaryapi.dev/api/v2/entries/en/book
```

### Example Response (abbreviated)
```json
[
  {
    "word": "book",
    "phonetic": "/bʊk/",
    "phonetics": [
      {
        "text": "/bʊk/",
        "audio": "https://api.dictionaryapi.dev/media/pronunciations/en/book-us.mp3",
        "sourceUrl": "...",
        "license": { "name": "BY 4.0", "url": "..." }
      }
    ],
    "meanings": [
      {
        "partOfSpeech": "noun",
        "definitions": [
          {
            "definition": "A set of written, printed, or blank pages...",
            "synonyms": ["volume", "tome"],
            "antonyms": [],
            "example": "He sat on the bench reading a book."
          }
        ],
        "synonyms": ["publication"],
        "antonyms": []
      },
      {
        "partOfSpeech": "verb",
        "definitions": [
          {
            "definition": "To reserve (something) for future use.",
            "synonyms": ["reserve", "schedule"],
            "antonyms": [],
            "example": "I booked a table at the restaurant."
          }
        ],
        "synonyms": [],
        "antonyms": []
      }
    ],
    "license": { "name": "CC BY-SA 3.0", "url": "..." },
    "sourceUrls": ["https://en.wiktionary.org/wiki/book"]
  }
]
```

### Multi-pronunciation Word Example
```
GET https://api.dictionaryapi.dev/api/v2/entries/en/lead
```
Returns two phonetics entries:
- `/liːd/` — to guide or conduct (verb)
- `/lɛd/`  — a heavy metal (noun)

### HTTP Status Codes

| Code | Meaning | App Handling |
|------|---------|-------------|
| `200` | Success | Display word details |
| `404` | Word not found | "No result found for word" |
| `5xx` | Server error | "Dictionary service error" |
| (timeout) | No response in 12s | "Check your internet connection" |
| (no network) | Axios network error | "Unable to reach the dictionary service" |

---

## E. State Variables

```js
// DictionaryScreen
const [searchTerm, setSearchTerm]         = useState('');   // current input text
const [suggestions, setSuggestions]       = useState([]);   // auto-suggest history items
const [entries, setEntries]               = useState([]);   // API response array
const [lastSearchedWord, setLastSearchedWord] = useState(''); // last successful word
const [loading, setLoading]               = useState(false);
const [errorMessage, setErrorMessage]     = useState('');
const [validationMessage, setValidationMessage] = useState('');
const [audioStates, setAudioStates]       = useState({});   // keyed by pronunciation id

// App
const [history, setHistory]               = useState([]);   // persisted via AsyncStorage
const [selectedHistoryWord, setSelectedHistoryWord] = useState({ word: '', timestamp: 0 }); 

// ThemeContext
const [isDarkMode, setIsDarkMode]         = useState(false); // persisted via AsyncStorage
```

---

## F. Validation Rules

| Rule | Trigger | Message |
|------|---------|---------|
| Empty input | `!word` | "Please enter a word before searching." |
| Too long | `word.length > 60` | "Please enter a shorter word or phrase." |
| Invalid chars | `/^[a-z][a-z '-]*$/i` fails | "Use English letters only. Apostrophes and hyphens are allowed." |
| Word not found | API 404 | "No dictionary result was found for '{word}'. Please try another word." |
| Network timeout | axios ECONNABORTED | "The request timed out. Please check your internet connection and retry." |
| No internet | No axios response | "Something went wrong. Check your internet connection." |
| Malformed data | Empty/non-array data | "Unable to display this word. The dictionary service returned an empty result." |
| No audio | `phonetic.audio === ''` | Hide audio button; show "No audio" badge |
