// Built-in defaults. The admin page (admin.html) saves changes online,
// which override these. Prices left blank show "Price on request".
window.DZ_DEFAULTS = {
  prices: {
    vehicles: [
      {id:'moto_click', name:'Honda Click 125 / 150 / 160'},
      {id:'moto_mio',   name:'Yamaha Mio i 125'},
      {id:'moto_adv',   name:'Honda ADV'},
      {id:'moto_pcx',   name:'Honda PCX'},
      {id:'moto',       name:'Other motorcycle'},
      {id:'car',  name:'Car'},
      {id:'suv',  name:'SUV / Pickup / Van'}
    ],
    // prices: {vehicleId: [from, to]} in pesos. A service only shows for the
    // vehicles listed in "for". Blank price = "Price on request".
    // Ryan's prices 2026-12-19, updated 2026-12-24 (Click wrap, printed range, car parts). All are estimates; final price after actual check.
    services: [
      {id:'stock_decals', name:'Stock decals',          for:['moto'], prices:{moto:[800,1200]}},
      {id:'uv_stock',     name:'UV print stock decals', for:['moto'], prices:{moto:[1200,1500]}},
      {id:'full_printed', name:'Printed decals',        for:['moto_click','moto_mio','moto'], prices:{moto_click:[2200,2200], moto_mio:[2200,2200], moto:[2200,3000]}},
      {id:'full_wrap_m',  name:'Full wrapping',         for:['moto_click','moto_mio','moto_adv','moto_pcx','moto'], prices:{moto_click:[3500,4500], moto_mio:[3500,3500], moto_adv:[4500,6000], moto_pcx:[6000,7000], moto:[3500,6000]}},
      {id:'full_wrap_in', name:'Full wrap incl. inner parts, heat guard & plate area', for:['moto_click'], prices:{moto_click:[5000,5500]}},
      {id:'parts_m',      name:'Parts by parts (e.g. left side only)', for:['moto_click','moto_mio','moto_adv','moto_pcx','moto'], prices:{}},
      {id:'car_hood',     name:'Hood',                  for:['car','suv'], prices:{car:[2500,3500], suv:[2500,3500]}},
      {id:'car_fender',   name:'Fender',                for:['car','suv'], prices:{car:[2000,3500], suv:[2000,3500]}},
      {id:'car_pano',     name:'Panoramic black (roof)', for:['car','suv'], prices:{car:[2500,3500], suv:[2500,3500]}},
      {id:'car_mirror',   name:'Side mirrors (left & right)', for:['car','suv'], prices:{car:[700,800], suv:[700,800]}},
      {id:'car_panel',    name:'Other panels (we measure first)', for:['car','suv'], prices:{}},
      {id:'full_color',   name:'Full wrap (color change)',         for:['car','suv'], prices:{}},
      {id:'full_print',   name:'Full wrap (custom printed design)', for:['car','suv'], prices:{}},
      {id:'partial',      name:'Partial wrap (hood, roof, accents)', for:['car','suv'], prices:{}},
      {id:'chrome',       name:'Chrome delete',                    for:['car','suv'], prices:{}}
    ],
    // Extra charge in percent for special finishes. Empty list = no finish choice.
    finishes: [],
    note:'Installation included, 1-month warranty. Final price depends on the unit, sticker size and design. Parts-by-parts jobs are priced after we measure or see the parts.'
  },
  info: {
    address: '561 MK Lina St., San Lorenzo Ville 2, San Sebastian, Lipa City, Batangas',
    mapQuery: '561 MK Lina St, San Sebastian, Lipa City, Batangas',
    // Ryan's shop pin (shared 2026-11-29). mapQuery can be set to exact
    // coordinates later, e.g. '13.9411,121.1631', for a precise map preview.
    mapLink: 'https://maps.app.goo.gl/KGVk3JsgYDFvwHy6A',
    // One entry per day, Sunday first. Times are 24-hour (17:00 = 5 PM).
    hours: [
      {d:'Sun',open:'',close:'',closed:true},
      {d:'Mon',open:'09:00',close:'17:00',closed:false},
      {d:'Tue',open:'09:00',close:'17:00',closed:false},
      {d:'Wed',open:'09:00',close:'17:00',closed:false},
      {d:'Thu',open:'09:00',close:'17:00',closed:false},
      {d:'Fri',open:'09:00',close:'17:00',closed:false},
      {d:'Sat',open:'09:00',close:'17:00',closed:false}
    ],
    hoursNote: 'Message us first so we can prepare for your visit.'
  },
  beforeAfter: [
    {before:'img/v_74c6c749.jpg', after:'img/v_7f8d8941.jpg', caption:'Red base wrap, then custom splatter graphics'}
  ]
};
