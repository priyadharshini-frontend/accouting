export function pageLimit(value:unknown,maximum=100):number{const parsed=Number(value??25);return Number.isInteger(parsed)&&parsed>0?Math.min(parsed,maximum):25;}
