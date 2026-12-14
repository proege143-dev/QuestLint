# QuestLint

[Türkçe](README.tr.md)

QuestLint checks JSON quest and mission data for Roblox games. It runs in your browser and keeps quest data in memory. It is an independent community tool and has no official Roblox affiliation.

![English QuestLint interface showing two valid quests and three passed checks](docs/images/questlint-en.jpg)

## Get started

1. Download and extract the source ZIP. After the repository is public, you can also use **Code → Download ZIP** on GitHub.
2. Keep the extracted files together and open `index.html` in a current browser. In Windows, open it from File Explorer. No build, installation, or server is required.
3. Select **Load sample**, drag a JSON file into the drop zone, use **Browse files**, or paste JSON into the editor.
4. After editing, select **Validate JSON**. Imported files and the built-in sample validate automatically.
5. Select a finding's location to move the cursor to it. Use **JSON** or **CSV** to download the current report.

The language menu switches the interface and finding descriptions between English and Turkish. Reports with more than 200 findings are shown on multiple pages. JSON and CSV exports include every finding and use stable severity and rule codes with messages in the selected language. JSON includes the summary and offsets. CSV contains one row per finding.

## Quest format

```json
{
  "quests": [
    {
      "id": "find_the_compass",
      "difficulty": "easy",
      "translations": {
        "en": "Find the compass.",
        "tr": "Pusulayı bul."
      }
    }
  ]
}
```

- The root is an object with a `quests` array. Each entry is an object. An empty array produces a warning.
- Each quest requires a non-blank string `id`, a `difficulty` of `easy`, `normal`, `hard`, or `expert`, and a `translations` object with non-blank string values for `en` and `tr`.
- IDs are compared after trimming surrounding whitespace. Comparisons are case-sensitive. A duplicate points to the later ID and names the first ID's path.
- Other fields are allowed and their domain-specific values are ignored. Duplicate object keys are rejected throughout the document, including inside extra fields.

Findings show a zero-based array path, one-based line and column, and a zero-based UTF-16 offset in JSON exports. Missing fields point to their parent object. Very long paths in syntax and duplicate-property findings are shortened, with exact coordinates retained. Browsers normalize editor line endings, so exported offsets refer to the editor text.

Try [the working island sample](examples/island-quests.json) or [the sample with validation errors](examples/invalid-quests.json).

| Example | Expected report |
| --- | --- |
| Load the island sample | 2 quests, 0 errors, 0 warnings, 3 passed checks |
| Import the invalid sample | 3 quests, 6 errors, 0 warnings, 2 passed checks |
| Paste `{"quests":[]}` | 0 quests, 0 errors, 1 warning, 1 passed check |

## Privacy and limits

The application loads its own local HTML, CSS, and scripts. It uses zero dependencies, network APIs, analytics, or accounts. Files are processed in memory and downloads are generated locally. Reloading discards the editor and report.

QuestLint accepts one UTF-8 JSON file up to 2 MiB at a time. Pasted input is limited to 2,097,152 UTF-16 code units, and JSON nesting is limited to 128 levels below the root. The validator uses a fixed schema. Custom schemas, batch validation, and Roblox Studio integration are outside this version.

## Development and release

Install Node.js 22 or newer to run tests. The browser app does not require Node.js.

```sh
node --test
```

`npm test` runs the same suite where npm is installed. GitHub Actions runs tests on Node.js 22 and 24 when the project is hosted on GitHub.

For a public release, review the source and license attribution, rerun the tests and [browser checks](CONTRIBUTING.md), and use the [changelog](CHANGELOG.md) for the `v0.1.0` release notes. Update the version in `package.json`, `validator.js`, the footer, and the changelog together for subsequent releases.

[MIT License](LICENSE)
