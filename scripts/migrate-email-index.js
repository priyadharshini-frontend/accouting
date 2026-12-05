// Run with mongosh against a BACKED-UP Ledgerline database before deploying the new auth index.
const duplicates = db.users.aggregate([
  { $group: { _id: "$email", count: { $sum: 1 }, ids: { $push: "$_id" } } },
  { $match: { count: { $gt: 1 } } }
]).toArray();
if (duplicates.length) {
  print("Duplicate email addresses exist. Resolve these records manually before continuing:");
  printjson(duplicates);
  quit(2);
}
const indexes = db.users.getIndexes();
const oldEmailIndex = indexes.find(index => index.name === "email_1" && !index.unique);
if (oldEmailIndex) db.users.dropIndex("email_1");
db.users.createIndex({ email: 1 }, { unique: true, name: "email_1" });
print("Unique global user email index is ready.");
