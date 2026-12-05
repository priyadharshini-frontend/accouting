export function dayStart(date:string):Date{const parsed=new Date(`${date}T00:00:00.000Z`);if(Number.isNaN(parsed.getTime()))throw new Error("Invalid date");return parsed;}
