// Built-in defaults. The admin page (admin.html) saves changes online,
// which override these. Prices left blank show "Price on request".
window.DZ_DEFAULTS = {
  prices: {
    vehicles: [
      {id:'moto', name:'Motorcycle / Scooter'},
      {id:'car',  name:'Car'},
      {id:'suv',  name:'SUV / Pickup / Van'}
    ],
    // prices: {vehicleId: [from, to]} in pesos. A service only shows for the
    // vehicles listed in "for". Blank price = "Price on request".
    services: [
      {id:'stock_decals', name:'Stock decals',        for:['moto'], prices:{moto:[700,1000]}},
      {id:'full_printed', name:'Full printed decals', for:['moto'], prices:{moto:[1300,2000]}},
      {id:'full_wrap_m',  name:'Full wrapping',       for:['moto'], prices:{moto:[2500,4500]}},
      {id:'special_size', name:'Special size (big bikes)', for:['moto'], prices:{moto:[4500,6000]}},
      {id:'full_color',   name:'Full wrap (color change)',         for:['car','suv'], prices:{}},
      {id:'full_print',   name:'Full wrap (custom printed design)', for:['car','suv'], prices:{}},
      {id:'partial',      name:'Partial wrap (hood, roof, accents)', for:['car','suv'], prices:{}},
      {id:'chrome',       name:'Chrome delete',                    for:['car','suv'], prices:{}}
    ],
    // Extra charge in percent for special finishes. Empty list = no finish choice.
    finishes: [],
    note:'Installation included. Final price depends on the unit and the design.'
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
