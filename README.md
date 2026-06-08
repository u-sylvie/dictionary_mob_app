# Dictionary Mobile App

Cross-platform React Native application for searching English words with the Free Dictionary API.

## Design Notes

### Application Architecture

- **Presentation layer:** React Native screens and reusable UI components.
- **Navigation layer:** Drawer navigation for search history and quick re-search.
- **Service layer:** Axios-based API client that fetches dictionary entries.
- **State layer:** Local React state for current word data, loading, errors, and search history.
- **Media layer:** Expo AV audio playback for available pronunciation files.

### Data Flow Diagram

```text
User
  |
  v
Search Screen Input
  |
  v
Input Validation
  |
  +-- invalid --> User-friendly validation message
  |
  v
Axios GET Request
  |
  v
Free Dictionary API
  |
  +-- success --> Parse JSON --> Store current result --> Render word details
  |
  +-- 404 --> Word not found message
  |
  +-- network/error --> Error message and retry option
```

### Endpoint

```text
GET https://api.dictionaryapi.dev/api/v2/entries/en/{word}
```

`{word}` is trimmed, validated, URL-encoded, and converted to lowercase before the request.

### Pages / Screens

- **Dictionary Search:** Search input, submit button, loading state, errors, empty state, and word details.
- **Search History Drawer:** Previously searched words, no duplicates, tap-to-search behavior.

### Activity 2: Display Word Details

1. Extract the main word, phonetics, meanings, and definitions from the API response.
2. Display the searched word prominently at the top of the screen.
3. Show phonetic spelling of the word.
4. Display each part of speech, such as noun, verb, and adjective.
5. List all definitions under their respective parts of speech.
6. Display example sentences when provided by the API.
7. Ensure the layout supports multiple meanings and long definitions.
8. Apply consistent styling and spacing for readability.

### Activity 3: Audio Pronunciation Feature

1. Check if an audio pronunciation URL exists in the API response.
2. Display a pronunciation(speaker) icon next to the word or phonetics.
3. Load the audio file from the provided URL.
4. Play the audio when the user taps the pronunciation icon.
5. Handle cases where multiple audio pronunciations are available.
6. Disable or hide the audio button if no pronunciation is provided.
7. Manage audio playback states(play,pause,stop).

### Activity 4: Drawer Navigation & Search History

1. Implement a drawer navigator in the application layout.
2. Create a search history data structure to store previously searched words.
3. Add each successfully searched word to the history list.
4. Display the list of searched words in the drawer menu.
5. Allow users to tap a word from the drawer.
6. Trigger a new API request when a history item is selected.
7. Refresh the word detail screen with the selected word's data.
8. Prevent duplicate entries in search history.

## Run

```bash
npm install
npm start
```

Then use Expo CLI to open the app on Android, iOS, or a physical phone.

## Test The API Beside The App

Open the API URL in a browser, Postman, or PowerShell by replacing `{word}` with the word you want to test:

```text
https://api.dictionaryapi.dev/api/v2/entries/en/hello
```

PowerShell example:

```powershell
Invoke-RestMethod -Uri "https://api.dictionaryapi.dev/api/v2/entries/en/hello"
```

If the API returns JSON data, the word exists in the API dictionary and the app should display it. If the API returns `404`, the word is not available in that dictionary source, so the app shows a "word not found" message.

Example: `abc` returns `404` from the API because it is usually treated as an abbreviation or letter sequence, not a dictionary word entry in this API.
