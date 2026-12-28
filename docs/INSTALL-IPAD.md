# Install Trip Forecast on your iPad

This puts the app on your iPad with a free Apple ID. No paid Apple membership is needed.

**You need:** an iPad on iPadOS 16.4 or later, a Windows PC or a Mac, a USB cable for the iPad, and an Apple ID.

**The catch:** an app signed with a free Apple ID stops opening after 7 days. Install it again (step 3) to get another 7 days.

## 1. Download the app

1. On the computer, sign in to GitHub and open [Releases](https://github.com/ronbuchanan77/trip-forecast/releases).
2. Open the newest **iPad build** and download `TripForecast.ipa`.

## 2. Install Sideloadly on the computer

Download it from [sideloadly.io](https://sideloadly.io). It is a free tool from a third party, not from Apple or from this project. It signs the app with your Apple ID and copies it to the iPad.

On Windows, Sideloadly needs the versions of iTunes and iCloud downloaded from Apple's website, not from the Microsoft Store. The Sideloadly page links to them.

## 3. Install on the iPad

1. Connect the iPad with the cable. If it asks, tap **Trust** and enter the passcode.
2. Open Sideloadly and drag `TripForecast.ipa` onto it.
3. Check that your iPad is selected, enter your Apple ID and press **Start**.
4. Enter your password, and the verification code if asked. Sideloadly receives these, so use a spare Apple ID if you would rather not give it your main one.

## 4. Allow the app to open (first time only)

1. **Settings → Privacy & Security → Developer Mode:** turn it on. The iPad restarts.
2. **Settings → General → VPN & Device Management:** tap your Apple ID, then **Trust**.
3. Open **Trip Forecast**.

## Updating, and keeping your trips

Install a newer `.ipa` the same way, with the same Apple ID, **without deleting the app first**. Your trips stay. Deleting the app deletes them, so export a backup from the app's Settings screen first.

## Making a new build

On GitHub open **Actions → iPad build → Run workflow**. This appears once the workflow is on the `main` branch. A new release shows up when it finishes.

## No computer, or tired of the 7 days?

Join the [Apple Developer Program](https://developer.apple.com/programs/) ($99 a year) and use TestFlight. Builds then install from the iPad itself and last 90 days. It needs some extra setup in this project.
