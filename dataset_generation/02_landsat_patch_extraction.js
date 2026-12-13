// SoilCarbonVision - Seasonal Landsat patch extraction

// Configuration

var CHUNK_NUM = 5; // 1, 2, 3, 4 or 5
var CHUNK_SEASON = 'winter'; // winter, summer, spring or autumn

var patchPixels = 73; // 9, 17, 33, 49 or 73
var scale = 30;
var fillValue = -9999;

var VALID_THRESH = 0.90;
var FILL_MAX_IMGS = 10;
var PRIMARY_WINDOW_DAYS = 30;
var FILL_WINDOW_DAYS = 60;

// Input sampling points
// Import the CSV corresponding to the selected season and chunk.

var points = ee.FeatureCollection(
  'projects/YOUR_PROJECT/assets/YOUR_CHUNK_ASSET'
);

Map.addLayer(points, {color: 'red'}, 'SOC points');

// Landsat collections
var L5 = ee.ImageCollection('LANDSAT/LT05/C02/T1_L2');
var L8 = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2');
var L9 = ee.ImageCollection('LANDSAT/LC09/C02/T1_L2');

// Quality masking
function maskLandsatQA(image) {
  var qa = image.select('QA_PIXEL');
  var radsat = image.select('QA_RADSAT');

  var mask = qa.bitwiseAnd(1 << 0).eq(0)  // fill
    .and(qa.bitwiseAnd(1 << 1).eq(0))     // dilated cloud
    .and(qa.bitwiseAnd(1 << 2).eq(0))     // cirrus
    .and(qa.bitwiseAnd(1 << 3).eq(0))     // cloud
    .and(qa.bitwiseAnd(1 << 4).eq(0))     // shadow
    .and(qa.bitwiseAnd(1 << 5).eq(0))     // snow
    .and(radsat.eq(0));                   // saturated pixels

  return image.updateMask(mask);
}

function tagSensor(col, name) {
  return col.map(function(img) { return img.set('sensor', name); });
}

var L5t = tagSensor(L5, 'L5_TM');
var L8t = tagSensor(L8, 'L8_OLI_TIRS');
var L9t = tagSensor(L9, 'L9_OLI2_TIRS2');

// Seasonal target date
function getBaseDate(point) {
  return ee.Date(point.get('target_date'));
}

// Sensor selection
function sensorMergedForYear(year) {
  year = ee.Number(year);
  var col_pre2013 = L5t;
  var col_2013_2020 = L8t;
  var col_2021plus = ee.ImageCollection(L9t.merge(L8t));

  return ee.ImageCollection(
    ee.Algorithms.If(year.gte(2021), col_2021plus,
      ee.Algorithms.If(year.gte(2013), col_2013_2020, col_pre2013)
    )
  );
}

// Terrain variables
var dem = ee.Image('USGS/SRTMGL1_003').select('elevation').rename('DEM');
var terrain = ee.Terrain.products(dem);
var slope = terrain.select('slope').rename('SLOPE');
var aspect = terrain.select('aspect').rename('ASPECT');
var hillshade = terrain.select('hillshade').rename('HILLSHADE');
var topo = dem.addBands([slope, aspect, hillshade]).toFloat();

function topoMatchedTo(img) {
  return topo.resample('bilinear')
             .reproject({crs: img.projection(), scale: scale});
}

function applyLandsatScale(img) {
  var optical = img.select('SR_B.*')
    .multiply(0.0000275)
    .add(-0.2);

  var thermal = img.select('ST_B.*')
    .multiply(0.00341802)
    .add(149.0);

  return img.addBands(optical, null, true)
            .addBands(thermal, null, true)
            .copyProperties(img, img.propertyNames());
}

// Image retrieval
function candidatesWindow(point, centerDate, windowDays, cloudMax) {
  var year = ee.Date(centerDate).get('year');
  var start = ee.Date(centerDate).advance(-windowDays, 'day');
  var end   = ee.Date(centerDate).advance(windowDays, 'day');

  return sensorMergedForYear(year)
    .filterBounds(point.geometry())
    .filterDate(start, end)
    .filter(ee.Filter.lt('CLOUD_COVER', cloudMax))
    .map(maskLandsatQA)
    .map(applyLandsatScale);
}

function candidatesPrimary(point, centerDate) {
  return candidatesWindow(point, centerDate, PRIMARY_WINDOW_DAYS, 20);
}

function candidatesFill(point, centerDate) {
  return candidatesWindow(point, centerDate, FILL_WINDOW_DAYS, 80);
}

// Image quality and gap filling
function patchRegion(point) {
  var radiusPx = (patchPixels - 1) / 2;
  var meters = ee.Number(radiusPx).multiply(scale);
  return point.geometry().buffer(meters);
}

function validFraction(img, point) {
  img = ee.Image(img);
  var valid = img.mask().reduce(ee.Reducer.min()).rename('VALID');
  var stats = valid.reduceRegion({
    reducer: ee.Reducer.mean(),
    geometry: patchRegion(point),
    scale: scale,
    maxPixels: 1e7
  });
  return ee.Number(stats.get('VALID'));
}

function centerValid(img, point) {
  img = ee.Image(img);
  var v = img.mask().reduce(ee.Reducer.min()).rename('CENTER_VALID');
  var d = v.reduceRegion({
    reducer: ee.Reducer.first(),
    geometry: point.geometry(),
    scale: scale,
    maxPixels: 1e7
  });
  return ee.Number(d.get('CENTER_VALID'));
}

function addDateDiff(col, baseDate) {
  baseDate = ee.Date(baseDate);
  return ee.ImageCollection(col)
    .map(function(img) {
      img = ee.Image(img);
      var diff = ee.Number(img.date().difference(baseDate, 'day')).abs();
      return img.set('dateDiffDays', diff);
    })
    .sort('CLOUD_COVER')
    .sort('dateDiffDays');
}

function fillMasked(base, fill) {
  base = ee.Image(base);
  fill = ee.Image(fill);
  return base.unmask(fill);
}

function gapFill(primary, fillCol, maxImgs) {
  primary = ee.Image(primary);
  fillCol = ee.ImageCollection(fillCol).limit(maxImgs);

  var filled = ee.Image(fillCol.iterate(function(img, acc) {
    img = ee.Image(img);
    acc = ee.Image(acc);
    return fillMasked(acc, img);
  }, primary));

  return filled;
}

function joinListAsString(listObj, sep) {
  sep = sep || '|';
  return ee.String(ee.List(listObj).join(sep));
}

// Image selection and gap filling
function getBestImageSafe(point) {

  var baseDate = getBaseDate(point);
  var offsets = ee.List([0, -1, 1, -2, 2]);

  // Primary image search across fallback years
  var primaryCollections = offsets.map(function(o) {
    o = ee.Number(o);
    var center = baseDate.advance(o, 'year');
    return addDateDiff(candidatesPrimary(point, center), center);
  });

  var primaryCol = ee.ImageCollection(
    primaryCollections.iterate(function(c, acc) {
      return ee.ImageCollection(acc).merge(ee.ImageCollection(c));
    }, ee.ImageCollection([]))
  );

  // Filter by central pixel validity
  primaryCol = primaryCol
    .map(function(img) {
      img = ee.Image(img);
      var cv = centerValid(img, point);
      return img.set('centerValid', cv);
    })
    .filter(ee.Filter.eq('centerValid', 1));

  var hasPrimary = primaryCol.size().gt(0);

  return ee.Dictionary(ee.Algorithms.If(hasPrimary.not(), { ok: false }, (function() {

    var primary = ee.Image(primaryCol.first());
    var primarySensor = ee.String(primary.get('sensor'));
    var primaryId = ee.String(primary.id());
    var primaryCloud = ee.Number(primary.get('CLOUD_COVER'));
    var primaryDateDiff = ee.Number(primary.get('dateDiffDays'));
    var primaryTime = ee.Number(primary.get('system:time_start'));
    var primaryDateStr = ee.Date(primaryTime).format('YYYY-MM-dd');

    var vb = validFraction(primary, point);
    var cvBefore = ee.Number(primary.get('centerValid'));

    // Supplementary image search
    var fillCollections = offsets.map(function(o) {
      o = ee.Number(o);
      var center = baseDate.advance(o, 'year');
      // Offset from the original target date
      return addDateDiff(candidatesFill(point, center), baseDate);
    });

    var fillAll = ee.ImageCollection(
      fillCollections.iterate(function(c, acc) {
        return ee.ImageCollection(acc).merge(ee.ImageCollection(c));
      }, ee.ImageCollection([]))
    );

    var fillSensors = ee.List(
      ee.Algorithms.If(primarySensor.compareTo('L5_TM').eq(0),
        ee.List(['L5_TM']),
        ee.List(['L8_OLI_TIRS', 'L9_OLI2_TIRS2'])
      )
    );

    var fillColAll = fillAll
      .filter(ee.Filter.inList('sensor', fillSensors))
      .filter(ee.Filter.neq('system:index', primary.get('system:index')))
      // Filter by central pixel validity
      .map(function(img) {
        img = ee.Image(img);
        var cv = centerValid(img, point);
        return img.set('centerValid', cv);
      })
      .filter(ee.Filter.eq('centerValid', 1));

    var fillCol = fillColAll.limit(FILL_MAX_IMGS);

    var fillIds = fillCol.aggregate_array('system:id');
    var fillDiffs = fillCol.aggregate_array('dateDiffDays');
    var fillClouds = fillCol.aggregate_array('CLOUD_COVER');

    var needFill = vb.lt(VALID_THRESH);

    var filled = ee.Image(ee.Algorithms.If(needFill,
      gapFill(primary, fillCol, FILL_MAX_IMGS),
      primary
    ));

    var va = validFraction(filled, point);

    // Final quality check
    var cvAfter = centerValid(filled, point);
    var okFinal = va.gte(VALID_THRESH).and(cvAfter.eq(1));

    var fillAvail = ee.Number(fillColAll.size());
    var fillUsed = ee.Number(fillCol.size());

    return ee.Dictionary({
      ok: okFinal,
      img: filled,

      primary_image_id: primaryId,
      primary_sensor: primarySensor,
      primary_dateDiffDays: primaryDateDiff,
      primary_cloud_cover: primaryCloud,
      primary_time_start: primaryTime,
      primary_image_date: primaryDateStr,

      modified: ee.Number(ee.Algorithms.If(needFill.and(okFinal), 1, 0)),
      valid_before: vb,
      valid_after: va,
      valid_thresh: VALID_THRESH,

      center_valid_primary: cvBefore,
      center_valid_after: cvAfter,

      fill_images_available: fillAvail,
      fill_images_used: ee.Number(ee.Algorithms.If(needFill, fillUsed, 0)),

      fill_image_ids: joinListAsString(fillIds, '|'),
      fill_dateDiffDays: joinListAsString(fillDiffs, '|'),
      fill_cloud_covers: joinListAsString(fillClouds, '|')
    });

  })()));
}

// Patch extraction
function makeSample(point) {
  point = ee.Feature(point);

  var pointId = point.get('point_id');
  var season = ee.Algorithms.If(
    point.propertyNames().contains('season'),
    point.get('season'),
    'unknown_season'
  );

  var best = getBestImageSafe(point);
  var ok = best.get('ok');

  return ee.Feature(ee.Algorithms.If(ok, (function() {

    var img = ee.Image(best.get('img'));
    var imgDate = ee.Date(img.get('system:time_start'));

    var landsatAll = img.select(img.bandNames()).toFloat();
    var topoImg = topoMatchedTo(img);
    var outImg = landsatAll.addBands(topoImg).toFloat();

    var landsatValid = landsatAll.mask()
      .reduce(ee.Reducer.min())
      .rename('VALID');
      
    var centerValidExported = landsatValid.reduceRegion({
        reducer: ee.Reducer.first(),
        geometry: point.geometry(),
        scale: scale,
        maxPixels: 1e7
        }).get('VALID');
    
    var outForArray = outImg
      .addBands(landsatValid)
      .unmask(fillValue)
      .toFloat();

    var radius = (patchPixels - 1) / 2;
    var arrayImg = outForArray.neighborhoodToArray(
      ee.Kernel.square({radius: radius, units: 'pixels'})
    );

    var sampled = ee.Feature(arrayImg.sample({
      region: point.geometry(),
      scale: scale,
      geometries: true,
      numPixels: 1
    }).first());

    var lonlat = point.geometry().coordinates();

    sampled = sampled.copyProperties(point);
    var validStats = landsatValid.reduceRegion({
      reducer: ee.Reducer.mean(),
      geometry: patchRegion(point),
      scale: scale,
      maxPixels: 1e7  
      });

    sampled = sampled.set({
      point_id: pointId,
      season: season,
      target_date: point.get('target_date'),
      
      image_date: imgDate.format('YYYY-MM-dd'),
      image_time_start: ee.Number(img.get('system:time_start')),
      chosen_sensor: ee.String(img.get('sensor')),
      image_id: ee.String(img.id()),

      primary_image_id: best.get('primary_image_id'),
      primary_sensor: best.get('primary_sensor'),
      primary_dateDiffDays: best.get('primary_dateDiffDays'),
      primary_cloud_cover: best.get('primary_cloud_cover'),
      primary_time_start: best.get('primary_time_start'),
      primary_image_date: best.get('primary_image_date'),
      center_valid_exported: centerValidExported,
      center_lon: lonlat.get(0),
      center_lat: lonlat.get(1),
      patch_pixels: patchPixels,
      scale_m: scale,
      fill_value: fillValue,

      modified: best.get('modified'),
      valid_before: best.get('valid_before'),
      valid_after: best.get('valid_after'),
      valid_thresh: best.get('valid_thresh'),

      center_valid_primary: best.get('center_valid_primary'),
      center_valid_after: best.get('center_valid_after'),
      exported_valid_fraction: validStats.get('VALID'),
      fill_images_available: best.get('fill_images_available'),
      fill_images_used: best.get('fill_images_used'),
      fill_image_ids: best.get('fill_image_ids'),
      fill_dateDiffDays: best.get('fill_dateDiffDays'),
      fill_cloud_covers: best.get('fill_cloud_covers'),

      chunk_num: CHUNK_NUM,
      chunk_season: CHUNK_SEASON
    });

    return sampled;

  })(), null));
}

var samples = ee.FeatureCollection(points.map(makeSample, true));

// TFRecord export
function pad2(n) { return ee.Number(n).format('%02d'); }
var exportName = 'SOC_' + CHUNK_SEASON + '_chunk' + pad2(CHUNK_NUM).getInfo() + '_' + patchPixels + 'px';

print('Export name:', exportName);
print('Points in chunk (input):', points.size());

Export.table.toDrive({
  collection: samples,
  description: exportName,
  folder: 'SOC_TFRecords_' + patchPixels,
  fileNamePrefix: exportName,
  fileFormat: 'TFRecord'
});