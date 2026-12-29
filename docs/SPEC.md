# Trip Forecast: Version 1 Spec

A personal iPhone and Android app, from one codebase, that holds trip itineraries and shows the forecast for each day's location. When no forecast exists yet, it says so and shows typical past weather instead, clearly labelled as not a forecast. It never guesses.

Items marked **[default]** were not discussed explicitly; they fill gaps in the agreed design and are open to change. Items marked **[verify]** have not been confirmed yet (see section 11).

## 1. Scope

**In version 1**
- Create, edit and delete trips, with one location per day
- Insert, delete and reorder days, with dates adjusting automatically
- Blended forecast from several free sources
- Typical weather, from past years, for days too far ahead to forecast
- Trip list, trip summary and day detail views
- Automatic refresh and pull-down refresh
- Offline viewing and trip editing
- Export and import of trips as a file

**Not in version 1:** accounts, sync, sharing, multiple locations per day, date-locked days, bookings, confidence or source comparison, notifications, severe weather alerts, widgets, calendar import, maps, background refresh, public store release.

## 2. Terms

| Term | Meaning |
|---|---|
| Trip | A name, a start date and an ordered list of days |
| Day | One position in a trip: a location, optional title and optional notes |
| Stay | A creation shortcut ("Rome, 4 nights") that adds one day per night. It is not stored. |
| Source | One weather model from Open-Meteo, or Visual Crossing |
| Typical weather | Averages of past years' recorded weather for that place and time of year. It is not a forecast. |
| Horizon | The last date for which any source can return a forecast |

## 3. Itinerary rules

### Dates
- A trip stores only its **start date**. Each day's date is `start date + position`, so dates cannot have gaps or duplicates.
- Dates are calendar dates (`YYYY-MM-DD`), never timestamps. Daylight saving and time zones cannot shift them.

### Edits

| Action | Result |
|---|---|
| Insert days | One by default, or up to 30 at once. Each copies the location of the day before the gap, with blank title and notes. Later days move later by the number added. |
| Insert before day 1 | The new days copy the old day 1's location. The start date stays; all existing days move later. **[default]** |
| Delete a day | Later days move one day earlier. |
| Delete day 1 | The start date stays; the remaining days move earlier. |
| Delete the only day | Not allowed. The app offers to delete the trip instead. **[default]** |
| Change the start date | The whole trip moves. |
| Drag a day | Dates stay in order; the location, title and notes move with the day. |
| Change a location | Only that day changes. |

- Insert and delete first show a preview: which days move, and the old and new end dates. The user confirms or cancels.
- After an insert, delete, reorder or start-date change, **Undo** restores the exact previous itinerary. It lasts until the next edit or until the user leaves the trip. **[default]**
- Deleting a trip asks for confirmation.
- Trips may overlap.

### Building a trip
1. Enter a name and start date.
2. Add stays: search for a place, then set the number of nights. On a travel day, the location is where the user sleeps that night.
3. The app adds the departure day as a final day at the last stay's location. The user can remove it. **[default]**
4. Edit any day individually.

Every day must have a location. Search results show city, region and country so that places with the same name can be told apart.

## 4. Forecast rules

### Sources
1. **Open-Meteo**, always on, no key: ECMWF (15 days), GFS (16 days), ICON (7.5 days) and GEM (10 days). Later days therefore blend fewer models. A model's day is used only if it covers all 24 hours.
2. **Visual Crossing**, always on, no key: 8 days, with hourly detail for the first 2. A key would extend this to 15 days, but Open-Meteo covers those, so the app has no key setting.

The app calls both directly; there is no server. Place search uses Open-Meteo's geocoding service, which returns coordinates, region, country and time zone.

Visual Crossing may fill dates past its forecast range with historical statistics. The app must **reject any value that is not a true forecast**, and must not use it as typical weather either, which has its own source below. **Without a key, statistics are not marked as such** when later dates are asked for. So always ask for the plain forecast, never for particular dates. As a safeguard, if a `source` field ever appears, accept only `fcst`, `obs` and `comb`.

### Blending
Each model counts as one source. For each date and hour, use only the sources that returned a value.

| Value | Blend |
|---|---|
| High, low, feels-like, hourly temperature | Median |
| Wind, humidity, UV, rain amount | Median |
| Rain chance | Average |
| Condition and icon | Most common category; a tie goes to the more severe **[default]** |
| Sunrise, sunset | First available source; these are calculated, not forecast |

- With an even number of values, the median is the mean of the middle two.
- Blend in metric at full precision; convert and round only for display.
- Missing values are left out, never treated as zero. If no source has a value, show "–".

### What each day shows

"Today" means today at that day's location. Today is forecast day 1.

| State | When | Display |
|---|---|---|
| Forecast | Days 1–10, at least one source has a high and a low | Blended forecast |
| Early outlook | Day 11 to the horizon, same data test | Forecast labelled "Early outlook – likely to change" |
| Too early | Past the horizon | "No forecast yet – expected around June 3", plus typical weather |
| Unavailable | Within the horizon, but no usable or saved data | "Forecast unavailable" |
| Past | Date has passed | Last saved forecast labelled "Last forecast", or "No forecast was saved" **[default]** |

- The expected date is `trip date − 14 days`, because the horizon is 15 days including today. Day 16 is not used: only one model reaches it.
- A failed request must never appear as "Too early", and "Too early" must never appear as an error.

### Typical weather
Shown only for "Too early" days. It disappears as soon as a real forecast is available.

- **Source:** Open-Meteo's historical weather service, free and without a key. Use the ERA5 dataset throughout, so all years are comparable. Request only the matching dates in each year: 10 small requests count as about 10 calls, while 10 unbroken years count as about 260.
- **Calculation [default]:** use the same calendar date plus 3 days either side, from the 10 most recent years for which that week's records are complete (about 70 days of records). February 29 uses February 28 in other years.
  - High and low: average of the recorded highs and lows
  - Rain: share of those days with at least 1 mm, shown as "Rain on about 3 in 10 days"
- **Never mixed:** it is never blended with a forecast, and never fills in for a missing or failed one.
- If it cannot be loaded, show the "No forecast yet" message alone.

**Making it obvious.** Every place that shows typical weather must:
- Say **"Typical"** next to the numbers, in words: "Typical: 75° / 58°"
- Use a separate style, with a dashed outline and muted colours, and **no sun, cloud or rain icon**
- Keep "No forecast yet – expected around June 3" visible beside it, except in the small trip-list strip, which shows "Typical" only

Day detail adds: "Not a forecast. Average for this time of year, based on 2016–2025", using the actual years. It shows no hourly values. Screen readers say "Typical weather, not a forecast" before the numbers.

### Saved forecasts
Forecasts are saved by **location and date**, not by day. After a shift, a day can therefore never show weather belonging to its old date.

## 5. Refresh and offline

- **Automatic:** when the app opens, returns to the foreground, or a trip is opened, fetch any location whose data is over 3 hours old. Skip past days, and do not request forecasts beyond the horizon.
- **Typical weather:** fetched once per location and date, then kept. Pull-down fetches it only if it is missing.
- **After an edit:** fetch any location and date that has no saved forecast.
- **Pull down:** always fetches. On the trip list it covers all current and upcoming trips; on a trip, that trip; on a day, that location.
- One request per provider covers all dates for a location. Identical requests in progress are shared.
- If some sources fail, blend the rest. If all fail, keep the saved forecast and its original time, and show a brief error.
- Every weather screen shows "Updated 2:15 PM". When locations differ, it shows the oldest time.
- Offline, show "Offline – updated yesterday 6 PM". Trip editing works; place search explains that it needs a connection.

## 6. Screens

**Trip list:** current and upcoming trips, soonest first, with name, dates, countdown and a small weather strip. A "Past" section holds finished trips, which no longer refresh.

**Trip summary:** one row per day with date, location, title, icon, high/low and rain chance, or the relevant message from section 4. Edit actions: insert, delete, drag, change start date. Each day's card has its own drag handle, add-day-after and delete buttons, so there is no separate arranging mode; a button above day 1 adds a day before it.

**Day detail:** hourly forecast in the destination's time zone, high/low, feels-like, rain chance and amount, wind, humidity, UV, sunrise/sunset, title and notes. Swipe to move between days. **[default]**

**Trip editor:** name, start date, stays and place search.

**Settings:** units, last result for each provider, export, import, and data credits.

**Display**
- Metric by default (°C, km/h and mm), with one switch to °F, mph and inches.
- Light and dark mode follow the phone.
- Every screen that shows weather links to its sources: "Weather data by Open-Meteo.com", and "Visual Crossing" when it is part of the blend. Both require this near the data. Settings also links the licence and says the data has been blended.
- Support large text and screen readers. Never use colour alone to convey meaning. Reorder by dragging, with no arrow buttons; offer "Move up / Move down" as screen reader actions and on touch and hold.

## 7. Data

```
Trip       id, name, startDate
Day        id, tripId, position, locationId, title?, notes?
Location   id, name, region?, country, latitude, longitude, timeZone
Forecast   locationId, date, daily values, hourly values, fetchedAt
Typical    locationId, date, high, low, rainShare, firstYear, lastYear
Settings   units
```

- **Export** writes all trips to a versioned JSON file through the share sheet. Forecasts and typical weather are not included.
- **Import** checks the whole file first, then adds its trips as new copies. It never overwrites, and an invalid file changes nothing. **[default]**

**Privacy:** no analytics. Weather providers receive coordinates and dates, and the search service receives typed place names. Trip names, titles and notes never leave the phone unless exported.

## 8. Technical design

React Native with Expo and TypeScript in strict mode; Expo Router for navigation, `expo-sqlite` for storage.

| Module | Responsibility |
|---|---|
| `itinerary` | Pure functions for dates, insert, delete, reorder, preview |
| `forecast/providers` | One adapter per provider, converting responses to a shared metric format |
| `forecast/blend` | Pure functions for blending |
| `typical` | Fetches past weather and calculates averages; kept separate from `forecast` |
| `forecast/availability` | Decides which state in section 4 applies |
| `forecast/refresh` | Staleness, fetching, partial failures, saving |
| `storage` | Database, migrations, export and import |
| `app` | Screens |

The clock and network are passed in, so tests can control them.

## 9. Acceptance tests

**Itinerary**
1. A June 1–5 trip with a day inserted after day 3 ends June 6. Days 1–3 keep their dates, and the new day has day 3's location.
2. Deleting day 1 of a June 1–5 trip leaves June 1–4, starting with the old day 2.
3. Undo after insert, delete, reorder and start-date change restores the itinerary exactly.
4. Shifts are correct across month end, year end, February 29 and daylight saving changes.

**Forecast**

5. Highs of 70, 72 and 90 blend to 72. Rain chances of 20%, 40% and 60% blend to 40%.
6. A day beyond the horizon shows "No forecast yet" with the correct expected date, and any numbers shown are labelled "Typical" with no weather icon.
7. Statistical values from Visual Crossing never reach the screen, and typical weather never enters a blend.
8. Day 10 has no early-outlook label; day 11 does.
9. After a shift, a day shows the forecast for its new date, or none.
10. "Today" is correct when the phone and destination are on different dates.

**Refresh**

11. Data 2h59m old is not refreshed automatically; data 3h01m old is. Pull-down fetches in both cases.
12. With one provider down, a forecast still appears. With both down, the saved forecast and its original time remain.
13. In airplane mode, saved trips and forecasts open, and edits survive a restart.

**Data**

14. Export then import reproduces every trip. A damaged file changes nothing.
15. An export contains only trips: no settings, forecasts or typical weather.

**Typical weather**

16. Known past records produce the correct average high, low and rain share, including around January 1 and February 29.
17. When a day comes within the horizon and a forecast arrives, typical weather is replaced by it.
18. If a forecast request fails within the horizon, the day shows "Forecast unavailable", not typical weather.
19. If typical weather cannot be loaded, the "No forecast yet" message still appears.

All items except 13 are automated. Item 13 and the main flows are also checked on a real iPhone and Android phone.

## 10. Build order

1. **Checks:** finish section 11 and save sample provider responses as test data.
2. **Itinerary:** date logic, storage, trip creation and editing.
3. **Forecast:** Open-Meteo, blending, availability states, typical weather, all three views.
4. **Refresh and offline:** automatic and pull-down refresh, saved forecasts.
5. **Second provider and backup:** Visual Crossing, Settings, export and import.
6. **Release:** accessibility, real-phone testing, installable builds.

**Installation:** develop free in Expo Go. Android then installs directly. A lasting iPhone install needs Apple's [$99/year membership](https://developer.apple.com/programs/whats-included/) and TestFlight, to be bought only once the app has proved useful. An iPad or iPhone can also be tested without the membership by [signing the built app with a free Apple ID](INSTALL-IPAD.md), which lasts 7 days at a time. TestFlight builds expire after [90 days](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/), so the app needs a fresh upload about four times a year.

**Running cost:** $0 for weather data in personal use. Releasing publicly would mean rechecking every provider's terms, because Open-Meteo's free service is for non-commercial use only.

## 11. Checks on outside services

**Confirmed from the providers' documentation and live requests, December 24–25, 2026**

| Check | Finding |
|---|---|
| Open-Meteo range | [Up to 16 days, including today](https://open-meteo.com/en/docs). ECMWF 15, GFS 16, ICON 7.5, GEM 10. |
| Open-Meteo limits | [Under 10,000 calls a day, 5,000 an hour and 600 a minute](https://open-meteo.com/en/terms), counted by internet address. [Over 10 variables or 2 weeks counts as more than one call](https://open-meteo.com/en/pricing). |
| Open-Meteo use | Free for private apps with no subscriptions or advertising |
| Open-Meteo credit | [CC BY 4.0](https://open-meteo.com/en/licence): a link next to the data, a link to the licence, and a note that data was changed |
| Rain chance | Comes from groups of model runs. A live request returned different values for each of the four models. |
| Full days per model | In a live request just after midnight UTC for Rome: ECMWF 14, GFS 15, ICON 7, GEM 9. So day 15 comes from GFS alone. |
| End of a model's range | The last, partial day has hourly values but no daily high or low. GFS and GEM still send rain chance for later days, and every model sends sunrise and sunset, so those alone do not make a day. |
| UV index | GFS only |
| Requests at once | The historical service refused some requests with "Too many concurrent requests". No limit is documented, so the app sends each service at most two at a time. |
| Historical data | [ERA5 from 1940, about 5 days behind](https://open-meteo.com/en/docs/historical-weather-api). A live request for 2016–2025 returned every day. |
| Place search | Live requests confirmed the fields. A search with no matches omits `results`. |
| Visual Crossing | [15-day forecast counts as one record; 1,000 free records a day](https://www.visualcrossing.com/weather-data-pricing/). [Saving and blending are allowed](https://www.visualcrossing.com/weather-service-terms/). Statistical values are marked [`stats`](https://www.visualcrossing.com/resources/documentation/weather-api/timeline-weather-api/). |
| Visual Crossing without a key | [Officially supported](https://www.visualcrossing.com/resources/documentation/weather-api/timeline-weather-api/), within fair-use limits per internet address. Live requests confirmed 8 forecast days and no `source` field. |

**Still to check**

That the app runs in Expo Go on a real iPhone and Android phone. Expo's checker reports it compatible.

Real replies are saved as test data in `src/forecast/fixtures/` and `src/typical/fixtures/`. `visualCrossingLaterDates.json` shows past averages arriving with nothing to mark them.

If a check contradicts this spec, update the spec before building on it.

**Sources ruled out:** Google Weather, because its [terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) (section 22.2) prohibit use in an app whose main purpose is weather information; Apple WeatherKit, because it needs the paid membership and a server to protect its key on Android; OpenWeather One Call, because it covers only about 8 days.
