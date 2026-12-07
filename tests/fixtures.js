// Sample data shaped like the real USGS GeoJSON feed.
export const sampleFeed = {
  type: 'FeatureCollection',
  features: [
    { id: 'a1', geometry: { coordinates: [139.69, 35.68, 10] }, properties: { mag: 5.4, place: '20 km E of Tokyo, Japan', time: 1_700_000_300_000, url: 'https://earthquake.usgs.gov/a1', tsunami: 0 } },
    { id: 'b2', geometry: { coordinates: [-118.24, 34.05, 8.2] }, properties: { mag: 2.1, place: '5 km S of Los Angeles, CA', time: 1_700_000_100_000, url: 'https://earthquake.usgs.gov/b2', tsunami: 0 } },
    { id: 'c3', geometry: { coordinates: [-79.38, 43.65, 5] }, properties: { mag: 3.3, place: '10 km N of Toronto, Canada', time: 1_700_000_200_000, url: 'https://earthquake.usgs.gov/c3', tsunami: 0 } },
    { id: 'd4', geometry: { coordinates: [142.0, 38.3, 30] }, properties: { mag: 7.1, place: 'off the east coast of Honshu, Japan', time: 1_700_000_050_000, url: 'https://earthquake.usgs.gov/d4', tsunami: 1 } },
    { id: 'e5', geometry: { coordinates: [10, 10, 1] }, properties: { mag: null, place: null, time: 1_700_000_000_000, url: 'x' } },
  ],
};
