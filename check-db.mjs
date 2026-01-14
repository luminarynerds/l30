import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL);

const types = await sql`
  SELECT typname FROM pg_type 
  WHERE typnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  AND typtype = 'e'
  ORDER BY typname
`;
console.log('Custom enum types:');
types.forEach(t => console.log(' -', t.typname));
await sql.end();
