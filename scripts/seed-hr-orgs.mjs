import fs from "fs";
import mongoose from "mongoose";

for (const f of [".env.local", ".env"]) {
  if (fs.existsSync(f)) {
    for (const line of fs.readFileSync(f, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  }
}

const magicscaleUsers = [
  { name: "Chahat Kumari", email: "chahatkumari.ops@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793075674286-h6jel8-face-biometric-1793075672487.jpg" },
  { name: "Priyanshu Kushwaha", email: "priyanshukushwaha.growth@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792829242932-m1oztw-face-biometric-1792829241585.jpg" },
  { name: "Yogesh Growth", email: "yogeshgrowth@magicscale.co.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792829176778-kqdwgt-face-biometric-1792829175618.jpg" },
  { name: "Akash Ops", email: "akash.ops@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792839401718-w4vg47-face-biometric-1792839400802.jpg" },
  { name: "Kapil Morya", email: "kapilmorya.growth@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792848685492-nhjzyi-face-biometric-1792848683620.jpg" },
  { name: "Shravan Mandal", email: "shravanmandal.growth@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792903675897-60a3tg-face-biometric-1792903673449.jpg" },
  { name: "Prince Singh", email: "princesingh.growth@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793067886263-rgf1il-face-biometric-1793067885091.jpg" },
  { name: "Ritik Kushwaha", email: "ritikkushwaha.growth@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793078394151-5vhpr9-face-biometric-1793078392320.jpg" },
  { name: "Vishal Sood", email: "vishalsood.tl@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793853934802-0dk8w9-face-biometric-1793853933561.jpg" },
  { name: "Ansh Kushwaha", email: "anshkushwaha@magicscale.co.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1796530673317-94ufpo-face-biometric-1796530671159.jpg" },
  { name: "Sakshi Kumari", email: "sakshikumari@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1797512462560-k85dkr-face-biometric-1797512460994.jpg" },
  { name: "Mehak Kumari", email: "mehak.retention@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1797169791755-gxuwbh-face-biometric-1797169779057.jpg" },
  { name: "Vivek Kunwar", email: "kunwarvivek254@gmail.com", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1795530264462-ok0rg7-face-biometric-1795530251662.jpg" },
  { name: "Abhay Kumar", email: "harsh.kushwaha@magicscale.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1795754290107-sauk67-face-biometric-1795754288625.jpg" },
  { name: "Vishal Kushwaha", email: "vishalkushwaha008855@gmail.com", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1795888974505-9tuomq-face-biometric-1795888973331.jpg" },
  { name: "Akash Verma", email: "akashverma32000@gmail.com", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1795888853110-58sbsq-face-biometric-1795888852434.jpg" },
  { name: "Neelam Kumari", email: "neelamkumari92111@gmail.com", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1796108128907-fp2muj-face-biometric-1796108126966.jpg" },
  // Terminated in prod HR export -> Inactive
  { name: "Preeti Panchal", email: "preeti.panchal@magicscale.in", role: "Member", status: "Inactive", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792846264450-bumw3e-face-biometric-1792846264186.jpg" },
  { name: "Akansha Kumari", email: "akansha.growth@magicscale.in", role: "Member", status: "Inactive", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792834510228-oufxaa-face-biometric-1792834509065.jpg" },
  { name: "Rishav Kumar", email: "rishav.growth@magicscale.in", role: "Member", status: "Inactive", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792830980806-63c42o-face-biometric-1792830979060.jpg" },
  { name: "Himanshu Sharma", email: "himanshusharma.tl@magicscale.in", role: "Member", status: "Inactive", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792995193433-3juqbg-face-biometric-1792995192572.jpg" },
];

const kravyUsers = [
  { name: "Ajit Kushwaha", email: "ajitkushwahacse@gmail.com", role: "Admin", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792839049308-kuo1x8-face-biometric-1792839046704.jpg" },
  { name: "Harsh Kumar", email: "harsh.kumar@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792721502335-nvokuq-face-biometric-1792721501572.jpg" },
  { name: "Dipti Singh", email: "dipti.singh@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793076726668-15gmnp-face-biometric-1793076725801.jpg" },
  { name: "Anurag Sood", email: "anurag.sood@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1796221024428-1zda49-face-biometric-1796221022294.jpg" },
  { name: "Shivansh Singh", email: "shivansh.singh@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792835650100-1zxs1k-face-biometric-1792835648105.jpg" },
  { name: "Pari Kumari", email: "pari.kumari@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1797653613613-ozlcgl-face-biometric-1797653612651.jpg" },
  { name: "Deepanshu Sharma", email: "deepanshu.sharma@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793012140020-6za2wc-face-biometric-1793012138959.jpg" },
  { name: "Ritesh Paal", email: "ritesh.pal@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793012164596-gsm8m0-face-biometric-1793012162589.jpg" },
  { name: "Arnav Srivastav", email: "arnav.srivastav@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1792835542345-sk57rl-face-biometric-1792835542216.jpg" },
  { name: "Deepak Lakhara", email: "deepak.lakhara@kravy.in", role: "Member", status: "Active", avatar: "https://getrepeat.s3.ap-south-1.amazonaws.com/hr/faces/1793257150742-fiwkf2-face-biometric-1793257148981.jpg" },
];

async function upsertMembers(db, organisationId, list, now) {
  let upserted = 0;
  let updated = 0;
  for (const u of list) {
    const email = u.email.toLowerCase();
    const userDoc = await db.collection("users").findOne({ email });
    const res = await db.collection("organizationmembers").updateOne(
      { organisationId, email },
      {
        $setOnInsert: {
          organisationId,
          name: u.name,
          email,
          role: u.role,
          joinedAt: now,
          createdAt: now,
        },
        $set: {
          status: u.status,
          avatar: u.avatar || "",
          ...(userDoc ? { userId: String(userDoc._id) } : {}),
          updatedAt: now,
        },
      },
      { upsert: true }
    );
    if (res.upsertedCount > 0) upserted++;
    else if (res.modifiedCount > 0) updated++;
  }
  return { total: list.length, upserted, updated };
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI not found in .env or .env.local");

  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const now = new Date();

  const magicOrg = await db.collection("organisations").findOne({ name: /magicscale/i });
  if (!magicOrg) throw new Error("Magicscale organisation not found");
  const magicOrgId = String(magicOrg._id);

  const ajitUser = await db.collection("users").findOne({ email: "ajitkushwahacse@gmail.com" });
  const ownerId = ajitUser ? String(ajitUser._id) : magicOrg.ownerId;

  let kravyOrg = await db.collection("organisations").findOne({ slug: "kravy-software-development" });
  if (!kravyOrg) {
    const ins = await db.collection("organisations").insertOne({
      ownerId,
      name: "Kravy Software Development",
      slug: "kravy-software-development",
      logo: "/logo.png",
      email: "ajitkushwahacse@gmail.com",
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    });
    kravyOrg = await db.collection("organisations").findOne({ _id: ins.insertedId });
  }
  const kravyOrgId = String(kravyOrg._id);

  const magicStats = await upsertMembers(db, magicOrgId, magicscaleUsers, now);
  const kravyStats = await upsertMembers(db, kravyOrgId, kravyUsers, now);

  console.log("Magicscale (" + magicOrgId + "):", magicStats);
  console.log("Kravy Software Development (" + kravyOrgId + "):", kravyStats);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
