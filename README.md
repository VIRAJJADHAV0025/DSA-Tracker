# DSA / Track
Local single-user web application. Requires Go 1.18+; no external dependencies.

Extract the ZIP, open a terminal in the extracted dsa-tracker folder, and run:

    go run main.go

Open http://localhost:8080 in your browser. On Windows use PowerShell; on Ubuntu use Terminal. Stop with Ctrl+C. If port 8080 is occupied, change both occurrences in main.go to another port.

Progress is stored automatically in progress.json in the working directory. Back up that file to preserve your progress. Do not delete it unless you want to reset. No login, cloud sync, or automatic LeetCode submission tracking. Revision due means seven days after marking solved. Revision can also be checked earlier manually.

Source: uploaded Zero to Placement DSA Sheet. All 191 rows, 92 starred problems, 16 topics, original embedded links, and 12-week plan included.

## Android APK (v2)
Upload all files including the hidden `.github/workflows/build-apk.yml` to the root of the existing GitHub repository. Open Actions > Build Android APK > Run workflow. Download DSA-Tracker-APK from Artifacts and extract app-debug.apk. This is a debug-signed personal-use APK. The Android app stores progress locally, separately from the Go web app. It does not need a server. Uninstalling or clearing app data removes progress. Enable daily reminders in the calendar and grant notification permission. Android may delay reminders due to battery restrictions. The 84-day plan distributes the original weekly problem ranges across seven days; completion counts are for assigned problems, not historical activity. No Google integration. APK compilation and device testing are not performed locally.
