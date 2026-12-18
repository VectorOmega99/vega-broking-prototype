/* Where this site finds the other Vega systems.
   Empty here: the static demo runs everything on one site and shares browser storage.
   When started with ./vega, each local server replaces this file with the real addresses, for example
   { api: 'http://localhost:8770', app: 'http://localhost:8771', mobile: 'http://localhost:8774', console: 'http://localhost:8772', tests: 'http://localhost:8773' } */
window.VEGA_ENV = window.VEGA_ENV || {};
