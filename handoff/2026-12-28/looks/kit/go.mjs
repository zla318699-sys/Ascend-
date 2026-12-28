import * as A from './a.mjs';let B={};try{B=await import('./b.mjs')}catch(e){if(e.code!='ERR_MODULE_NOT_FOUND')throw e}
const all={...A,...B};const [,,names,k]=process.argv;for(const n of names.split(','))all[n]().save(+(k||1));
