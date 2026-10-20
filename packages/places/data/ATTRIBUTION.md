# Attribution

Place names, coordinates, populations, administrative-division names and time zone
assignments in this directory are derived from **GeoNames** (<https://www.geonames.org>),
the `cities1000` extract with `admin1CodesASCII`, `countryInfo` and `alternateNamesV2`,
licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**:
<https://creativecommons.org/licenses/by/4.0/>.

Changes made: the dump was filtered to a small field set (id, name, ASCII name, admin1
name, country, coordinates rounded to 5 decimals, IANA zone, population), a small set of
English, Hindi (Devanagari) and historical alternate names was kept, a few historical
names (for example Bombay, Calcutta, Madras) were added by hand, and the result was
split into static search and nearest-place shards. See `SOURCE.json` for the pinned
source files (sha256 and download date).

## Web footer (required wherever this data is shown)

> Place data &copy; [GeoNames](https://www.geonames.org), licensed under
> [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modified.

The credit must be visible to users of the app (footer or About page), link to GeoNames
and to the licence, and say the data was modified.
