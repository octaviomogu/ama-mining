import { fromUrl } from 'geotiff';

const url =
  'https://copernicus-dem-30m.s3.amazonaws.com/' +
  'Copernicus_DSM_COG_10_S42_00_W073_00_DEM/' +
  'Copernicus_DSM_COG_10_S42_00_W073_00_DEM.tif';

console.log('AMA DEM ENGINE - TEST 001');

const tiff = await fromUrl(url, {
  allowFullFile: false
});

const image = await tiff.getImage();

console.log('Width:', image.getWidth());
console.log('Height:', image.getHeight());
console.log('Bounding box:', image.getBoundingBox());
console.log('Resolution:', image.getResolution());
console.log('Origin:', image.getOrigin());
console.log('NoData:', image.getGDALNoData());
console.log('GeoKeys:', image.getGeoKeys());

const x = Math.floor(image.getWidth() / 2);
const y = Math.floor(image.getHeight() / 2);

const raster = await image.readRasters({
  window: [x - 32, y - 32, x + 32, y + 32],
  samples: [0],
  interleave: true
});

const noData = image.getGDALNoData();

const values = Array.from(raster).filter(
  v => Number.isFinite(v) && v !== noData
);

if (!values.length) {
  throw new Error('No valid elevation samples');
}

const min = Math.min(...values);
const max = Math.max(...values);
const mean = values.reduce((a,b) => a+b,0) / values.length;

console.log('Raster:', raster.width, 'x', raster.height);
console.log('Valid samples:', values.length);
console.log('Minimum:', min.toFixed(2), 'm');
console.log('Maximum:', max.toFixed(2), 'm');
console.log('Mean:', mean.toFixed(2), 'm');
console.log('Elevation range:', (max-min).toFixed(2), 'm');

console.log('AMA DEM TEST OK');