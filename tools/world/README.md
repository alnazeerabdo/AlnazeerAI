# المدينة الحية

`world.js` هو مصدر المشهد ثلاثي الأبعاد في خلفية الموقع. بعد أي تعديل:

    cd tools/world && npm install && npm run build

ينتج `assets/js/world.js`. ثم ارفع `asset_version` في `_config.yml`.
كل قسم في الصفحات يختار مشهده بالخاصية `data-scene`، والمشاهد معرّفة في أول `world.js`.
