# SoilCarbonVision (SCV)

SoilCarbonVision (SCV) is a multimodal, multiscale and
multiseasonal dataset developed to support soil organic
carbon (SOC) prediction using Earth observation and
machine learning.

The dataset integrates laboratory-measured SOC concentrations
from the Open Soil Spectral Library (OSSL v1.2) with Landsat
satellite imagery and topographic information.

SoilCarbonVision provides spatial neighbourhoods at multiple
scales and seasonal acquisition periods, enabling researchers
to investigate the role of spatial context, seasonal
variability and soil depth in SOC prediction.

![SoilCarbonVision overview](figures/soilcarbonvision_overview.png)

*Conceptual overview of SoilCarbonVision and its intended
use for soil organic carbon estimation.*

## Dataset Overview

- 92,933 satellite image patches.
- Five spatial scales.
- Four seasonal acquisition periods.
- Three Landsat sensors.
- Spatial resolution of 30 metres.
- 42,253 soil measurements in the preprocessed soil table.
- Original soil horizon designations, where available.
- 100 TFRecord files.

### Spatial and Seasonal Distribution

| Patch size | Spatial extent | Winter | Spring | Summer | Autumn | Total |
|---|---|---:|---:|---:|---:|---:|
| 9 x 9 | 270 x 270 m | 3,823 | 5,403 | 5,573 | 5,338 | 20,137 |
| 17 x 17 | 510 x 510 m | 3,653 | 5,238 | 5,311 | 5,129 | 19,331 |
| 33 x 33 | 990 x 990 m | 3,438 | 4,975 | 4,979 | 4,915 | 18,307 |
| 49 x 49 | 1,470 x 1,470 m | 3,363 | 4,815 | 4,818 | 4,812 | 17,808 |
| 73 x 73 | 2,190 x 2,190 m | 3,288 | 4,664 | 4,654 | 4,744 | 17,350 |
| **Total** | | **17,565** | **25,095** | **25,335** | **24,938** | **92,933** |

### Sensor Distribution

| Patch size | Landsat 5 | Landsat 8 | Landsat 9 |
|---|---:|---:|---:|
| 9 x 9 | 3,337 | 16,653 | 147 |
| 17 x 17 | 2,605 | 16,580 | 146 |
| 33 x 33 | 1,703 | 16,459 | 145 |
| 49 x 49 | 1,260 | 16,403 | 145 |
| 73 x 73 | 940 | 16,265 | 145 |
| **Total** | **9,845** | **82,360** | **728** |

### Representative Multimodal Inputs

![Representative SoilCarbonVision patches](figures/soilcarbonvision_examples.png)

*Examples of 49 x 49 pixel patches from Canada, Mozambique
and Peru, illustrating true-colour RGB composites,
near-infrared false-colour composites, surface temperature
and terrain slope.*

## Dataset Availability

The dataset will be distributed through Zenodo.

- Dataset DOI: https://doi.org/10.5281/zenodo.25127988
- Associated publication: To be added.

The dataset files are distributed separately from the
source code due to their size.

## Repository Structure

After downloading and organising the dataset, the expected
directory structure is:

```text
SoilCarbonVision/
├── dataset/
│   ├── ossl_all_L1_v1.2.csv
│   ├── generated/
│   │   ├── df_all_measurements.csv
│   │   └── df_all_measurements_with_horizons.csv
│   └── imagery/
│       ├── SOC_TFRecords_9/
│       ├── SOC_TFRecords_17/
│       ├── SOC_TFRecords_33/
│       ├── SOC_TFRecords_49/
│       └── SOC_TFRecords_73/
├── dataset_generation/
│   ├── 01_soil_preprocessing.ipynb
│   ├── 02_landsat_patch_extraction.js
│   └── 03_soil_horizon_mapping.ipynb
├── examples/
│   └── visualize_patch.ipynb
├── requirements.txt
├── DATA_LICENSE.md
├── CITATION.cff
└── README.md
```

The original OSSL CSV file is required only when reproducing
the soil preprocessing and horizon mapping stages.

## Download and Setup

Download the dataset from Zenodo:

https://doi.org/10.5281/zenodo.25127988

The dataset is distributed as separate ZIP archives for each
patch size. Users may download one or more spatial scales
depending on their research requirements.

| Archive | Patch size | Download size |
|---|---|---:|
| SOC_TFRecords_9.zip | 9 x 9 | 83.64 MB |
| SOC_TFRecords_17.zip | 17 x 17 | 257.19 MB |
| SOC_TFRecords_33.zip | 33 x 33 | 926.83 MB |
| SOC_TFRecords_49.zip | 49 x 49 | 1.88 GB |
| SOC_TFRecords_73.zip | 73 x 73 | 3.86 GB |

Download the soil measurement tables alongside the selected
imagery archives.

From the root of the repository, create the required
directories:

```bash
mkdir -p dataset/imagery dataset/generated
```

Extract each downloaded imagery archive into
`dataset/imagery/`. The archives already contain their
corresponding `SOC_TFRecords_*` directories.

For example, assuming the archive is in your Downloads folder:

```bash
unzip ~/Downloads/SOC_TFRecords_73.zip -d dataset/imagery/
```

Place the following CSV files in `dataset/generated/`:

- `df_all_measurements.csv`
- `df_all_measurements_with_horizons.csv`

The second table includes the original soil horizon
designations and is recommended for general dataset usage.

For users interested in reproducing the image extraction
workflow, extract `seasonal_points.zip` into
`dataset/generated/`:

```bash
unzip ~/Downloads/seasonal_points.zip -d dataset/generated/
```

The seasonal acquisition requests and original OSSL CSV
are not required to run the visualisation example.

Once the files are organised, proceed with the installation
instructions below.

## Installation

The reference environment was tested using Python 3.11.18.

Create and activate a dedicated Python environment:

```bash
conda create -n soilcarbonvision python=3.11 pip
conda activate soilcarbonvision
```

Install the required dependencies:

```bash
python -m pip install -r requirements.txt
```

Register the environment as a Jupyter kernel:

```bash
python -m ipykernel install --user \
    --name soilcarbonvision \
    --display-name "Python (SoilCarbonVision)"
```

Open the notebooks using Jupyter or a compatible notebook
interface and select the SoilCarbonVision kernel.

A GPU is not required to run the example notebook.

## Dataset Generation

The dataset generation workflow consists of three stages.

### 1. Soil Data Preprocessing

`dataset_generation/01_soil_preprocessing.ipynb`

Processes the original OSSL data, applies spatial and temporal
eligibility criteria, assigns location-year identifiers and
generates soil measurement tables and seasonal acquisition
requests.

### 2. Landsat Patch Extraction

`dataset_generation/02_landsat_patch_extraction.js`

Google Earth Engine script used to extract Landsat imagery
and topographic information at five spatial scales.

The extraction procedure incorporates image quality filtering,
temporal fallback and gap-filling.

The seasonal target dates are:

| Season | Target date |
|---|---|
| Winter | February 3 |
| Spring | May 5 |
| Summer | August 6 |
| Autumn | November 6 |

The primary image search uses a temporal window of +/- 30 days.
Gap-filling uses a wider window of +/- 60 days.

Temporal fallback considers the observation year and offsets
of -1, +1, -2 and +2 years.

The exported patches are stored in TFRecord format.

To reproduce the extraction procedure, upload the seasonal
acquisition requests to Google Earth Engine and configure
the asset, patch size, season and chunk parameters.

### 3. Soil Horizon Mapping

`dataset_generation/03_soil_horizon_mapping.ipynb`

Associates the preprocessed soil measurements with their
original OSSL records to recover soil layer identifiers
and original horizon designations.

The original measurement table is preserved, and the recovered
information is provided in a separate CSV file.

Ambiguous matches are explicitly identified rather than
resolved through arbitrary selection.

## Dataset Format

### TFRecord Organisation

Each spatial scale contains 20 TFRecord files, corresponding
to four seasons and five chunks per season.

The filename convention is:

```text
SOC_<season>_chunk<chunk_number>_<patch_size>px.tfrecord
```

For example:

```text
SOC_spring_chunk05_73px.tfrecord
```

Each record represents one exported image patch and its
associated metadata.

### Landsat Bands

The spectral bands retain their original sensor-specific names.

| Spectral information | Landsat 5 | Landsat 8/9 |
|---|---|---|
| Blue | SR_B1 | SR_B2 |
| Green | SR_B2 | SR_B3 |
| Red | SR_B3 | SR_B4 |
| Near-infrared | SR_B4 | SR_B5 |
| Shortwave infrared 1 | SR_B5 | SR_B6 |
| Shortwave infrared 2 | SR_B7 | SR_B7 |
| Surface temperature | ST_B6 | ST_B10 |

Surface reflectance is dimensionless, and surface temperature
is expressed in Kelvin.

The following scaling transformations were applied during
image extraction:

```text
Surface reflectance = DN * 0.0000275 - 0.2
Surface temperature = DN * 0.00341802 + 149.0
```

These transformations have already been applied to the
exported reflectance and surface temperature bands.
They should not be applied again.

### Topographic Variables

| Field | Description | Unit |
|---|---|---|
| DEM | Digital elevation model | Metres |
| SLOPE | Terrain slope | Degrees |
| ASPECT | Terrain aspect | Degrees |
| HILLSHADE | Terrain illumination | 0-255 |

Topographic information was derived from the SRTMGL1_003
elevation product.

### Auxiliary Landsat Bands

The exported records also retain sensor-specific auxiliary
bands from the original Landsat products.

| Field | Description |
|---|---|
| QA_PIXEL | Pixel quality information |
| QA_RADSAT | Radiometric saturation information |
| SR_ATMOS_OPACITY | Atmospheric opacity |
| SR_CLOUD_QA | Cloud quality information |
| SR_QA_AEROSOL | Aerosol quality information |
| ST_ATRAN | Atmospheric transmittance |
| ST_CDIST | Distance to clouds |
| ST_DRAD | Downwelled radiance |
| ST_EMIS | Surface emissivity |
| ST_EMSD | Emissivity standard deviation |
| ST_QA | Surface temperature uncertainty |
| ST_TRAD | Thermal radiance |
| ST_URAD | Upwelled radiance |

The auxiliary bands retain their original product scaling.
Their availability depends on the Landsat sensor.

Refer to the official product documentation for the
corresponding units, scale factors and quality bit definitions:

- Landsat 5:
  https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LT05_C02_T1_L2

- Landsat 8:
  https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_L2

- Landsat 9:
  https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC09_C02_T1_L2

### Pixel Validity

The `VALID` field contains the exported pixel-level
Landsat validity mask.

Missing or invalid numerical values are represented using
the fill value `-9999`.

Spatial arrays are stored as flattened float32 arrays with
`patch_pixels * patch_pixels` elements.

The example notebook demonstrates how to reconstruct the
two-dimensional arrays and derive Landsat, terrain and
combined validity masks.

### Spatial and Temporal Metadata

| Field | Description |
|---|---|
| point_id | Location-year identifier |
| center_lat | Latitude of the sampling location |
| center_lon | Longitude of the sampling location |
| year | Original year information |
| obs_year | Soil observation year |
| season | Seasonal acquisition period |
| target_date | Target acquisition date |
| target_date_str | Redundant numerical representation of the target date |
| patch_pixels | Patch dimension in pixels |
| scale_m | Spatial resolution in metres |
| chunk_num | Export chunk identifier |
| chunk_season | Auxiliary export season label |
| system:index | Google Earth Engine feature identifier |

### Image Acquisition Metadata

| Field | Description |
|---|---|
| chosen_sensor | Landsat sensor associated with the exported patch |
| image_id | Image identifier |
| image_date | Image acquisition date |
| image_time_start | Image timestamp |
| primary_sensor | Sensor of the primary image |
| primary_image_id | Primary image identifier |
| primary_image_date | Primary image acquisition date |
| primary_time_start | Primary image timestamp |
| primary_dateDiffDays | Temporal difference metadata for the primary image |
| primary_cloud_cover | Primary image cloud cover |

Sensor identifiers are:

- `L5_TM`: Landsat 5.
- `L8_OLI_TIRS`: Landsat 8.
- `L9_OLI2_TIRS2`: Landsat 9.

### Quality and Gap-Filling Metadata

| Field | Description |
|---|---|
| valid_before | Valid pixel fraction before gap-filling |
| valid_after | Valid pixel fraction after gap-filling |
| exported_valid_fraction | Valid pixel fraction estimated during export |
| center_valid_primary | Central pixel validity in the primary image |
| center_valid_after | Central pixel validity after gap-filling |
| center_valid_exported | Central pixel validity during export |
| valid_thresh | Validity threshold used during extraction |
| fill_value | Numerical fill value |
| modified | Image modification indicator |
| fill_images_available | Number of available gap-filling images |
| fill_images_used | Number of gap-filling images used |
| fill_image_ids | Gap-filling image identifiers |
| fill_dateDiffDays | Gap-filling temporal difference metadata |
| fill_cloud_covers | Gap-filling image cloud cover information |

### Soil Metadata in TFRecords

| Field | Description |
|---|---|
| datasetcode_ascii_txt | Original soil dataset identifier |
| oc_usdac729_wpct | Exported SOC concentration metadata |
| layerupperdepth_usda_cm | Upper soil sampling depth |
| layerlowerdepth_usda_cm | Lower soil sampling depth |

For applications involving SOC prediction, users should
refer to the separate soil measurement table and associate
measurements with image patches using `point_id`.

A location-year unit may contain multiple soil measurements
corresponding to different sampling depths or soil layers.

### Soil Measurement Table

The horizon-enriched soil measurement table is available as:

```text
dataset/generated/df_all_measurements_with_horizons.csv
```

| Field | Description |
|---|---|
| measurement_id | Unique soil measurement identifier |
| longitude | Longitude in decimal degrees |
| latitude | Latitude in decimal degrees |
| year | Original year information |
| oc_usda.c729_w.pct | Soil organic carbon concentration (% by weight) |
| layer.upper.depth_usda_cm | Upper sampling depth (cm) |
| layer.lower.depth_usda_cm | Lower sampling depth (cm) |
| dataset.code_ascii_txt | Original soil dataset identifier |
| obs_year | Soil observation year |
| point_id | Location-year identifier |
| layer_uuid | Original OSSL layer identifier, when uniquely matched |
| horizon_original | Original soil horizon designation |
| match_status | Outcome of the original record matching procedure |

The preprocessed soil table contains 42,253 measurements.
Not all measurements necessarily have corresponding imagery
at every spatial scale or seasonal acquisition period.

The original horizon designations are preserved without
harmonising them into a common classification system.

### Soil Data Sources

| Source | Number of measurements |
|---|---:|
| KSSL.SSL | 38,271 |
| ICRAF.ISRIC | 1,887 |
| AFSIS1.SSL | 1,836 |
| SCHIEDUNG.SSL | 259 |
| **Total** | **42,253** |

## Usage Example

Open the following notebook:

```text
examples/visualize_patch.ipynb
```

Configure the desired spatial scale, season, chunk and
record index.

```python
PATCH_SIZE = 73
SEASON = "spring"
CHUNK = 5
RECORD_INDEX = 0
```

The notebook demonstrates:

- TFRecord decoding.
- Metadata inspection.
- Automatic Landsat sensor identification.
- True-colour and false-colour composites.
- Individual spectral band visualisation.
- Topographic variable visualisation.
- Pixel validity masks.
- Association with SOC measurements and soil horizons.

### Example Sensor Configurations

The following configurations provide examples of all
three supported sensors.

| Sensor | PATCH_SIZE | SEASON | CHUNK | RECORD_INDEX |
|---|---:|---|---:|---:|
| Landsat 5 | 73 | autumn | 1 | 0 |
| Landsat 8 | 73 | autumn | 2 | 86 |
| Landsat 9 | 73 | autumn | 4 | 1469 |

The notebook automatically adapts the spectral band selection
to the sensor associated with the selected record.

## Data Usage Notes

- Use `season` rather than `chunk_season` for seasonal
  identification. The latter is an auxiliary export label
  and is inconsistent in a subset of spring records.

- Use the textual `target_date` field rather than
  `target_date_str`, which is subject to float32 rounding.

- Prefer textual acquisition dates over numerical timestamps
  when exact temporal precision is required.

- The target acquisition date and actual image acquisition
  date may differ due to the temporal search and fallback
  procedures.

- The original SOC measurements and horizon designations
  should be retrieved from the separate soil measurement
  table.

- Soil measurements, seasonal acquisitions and spatial
  scales may share the same location-year identifier.
  This dependence should be considered when designing
  training and evaluation datasets.

## Citation

If you use SoilCarbonVision in your research, please cite
the associated dataset and publication.

The full bibliographic references will be provided upon
publication.

## License

The SoilCarbonVision database is distributed under the
Open Data Commons Open Database License (ODbL) v1.0,
subject to the original data source conditions.

See [DATA_LICENSE.md](DATA_LICENSE.md) for details.

### Source Code

The original source code and Jupyter notebooks in this
repository are licensed under the MIT License.

This license does not apply to the dataset or third-party
data contents.

#### MIT License

Copyright (c) 2026 SoilCarbonVision contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Acknowledgements

SoilCarbonVision builds upon the Open Soil Spectral Library,
the USGS Landsat programme, the Shuttle Radar Topography
Mission and Google Earth Engine.

We acknowledge the organisations and data contributors
responsible for making these resources available to the
scientific community.
