const { searchCroma } = require('./scrapers/croma');
const { searchRelianceDigital } = require('./scrapers/reliance');
const { searchJioMart } = require('./scrapers/others');

async function testScrapers() {
  const query = 'iPhone 15';
  console.log(`Testing scrapers with query: "${query}"...`);

  console.log('\n--- Testing Croma ---');
  const croma = await searchCroma(query);
  console.log(`Croma count: ${croma.length}`);
  if (croma.length > 0) console.log(croma[0]);

  console.log('\n--- Testing Reliance Digital ---');
  const reliance = await searchRelianceDigital(query);
  console.log(`Reliance count: ${reliance.length}`);
  if (reliance.length > 0) console.log(reliance[0]);

  console.log('\n--- Testing JioMart ---');
  const jiomart = await searchJioMart(query);
  console.log(`JioMart count: ${jiomart.length}`);
  if (jiomart.length > 0) console.log(jiomart[0]);
}

testScrapers().catch(console.error);
