export function formatSAR(halalas:number,locale="en-SA"):string{return new Intl.NumberFormat(locale,{style:"currency",currency:"SAR"}).format(halalas/100);}
