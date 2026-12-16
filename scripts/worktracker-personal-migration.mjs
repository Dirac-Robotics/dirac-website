export async function migratePersonalGoals(tx) {
  const [row] =
    await tx`SELECT content FROM worktracker.workspace WHERE singleton FOR UPDATE`;
  const shared = row.content;
  const owners = new Map(
    shared.goals
      .filter((g) => g.scope === "Personal")
      .map((g) => [g.id, g.owners.length === 1 ? g.owners[0] : null]),
  );
  const projectOwners = new Map(
    shared.projects
      .filter((p) => owners.has(p.parent))
      .map((p) => [p.id, owners.get(p.parent)]),
  );
  for (const member of new Set(owners.values())) {
    const belongs = (project) => projectOwners.get(project) === member;
    const moved = {
      goals: shared.goals.filter((g) => owners.get(g.id) === member),
      projects: shared.projects.filter((p) => belongs(p.id)),
      tasks: shared.tasks.filter((t) => belongs(t.parent)),
      entries: shared.entries.filter((e) => belongs(e.project)),
    };
    const files = moved.entries.filter((e) => e.file).map((e) => e.id);
    // Multiple legacy owners cannot identify a single private recipient.
    // Preserve those branches and their files outside all employee-facing tables.
    if (member === null) {
      await tx`CREATE TABLE IF NOT EXISTS worktracker.unassigned_personal (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, content jsonb NOT NULL, files jsonb NOT NULL)`;
      await tx`INSERT INTO worktracker.unassigned_personal(content,files)
        SELECT ${tx.json(moved)}, COALESCE(jsonb_agg(jsonb_build_object('entry_id',entry_id,'name',name,'base64',encode(bytes,'base64'))),'[]'::jsonb)
        FROM worktracker.files WHERE entry_id=ANY(${tx.array(files)}::text[])`;
    } else {
      await tx`INSERT INTO worktracker.personal_workspace(member_id,content) VALUES(${member},${tx.json(moved)})`;
      if (files.length)
        await tx`INSERT INTO worktracker.personal_files(member_id,entry_id,name,bytes)
        SELECT ${member},entry_id,name,bytes FROM worktracker.files WHERE entry_id IN ${tx(files)}`;
    }
    if (files.length)
      await tx`DELETE FROM worktracker.files WHERE entry_id IN ${tx(files)}`;
    for (const key of Object.keys(moved)) {
      const ids = new Set(moved[key].map((item) => item.id));
      shared[key] = shared[key].filter((item) => !ids.has(item.id));
    }
  }
  console.log(
    "Legacy personal goals moved:",
    owners.size,
    "awaiting ownership resolution:",
    [...owners.values()].filter((v) => v === null).length,
  );
  if (owners.size)
    await tx`UPDATE worktracker.workspace SET content=${tx.json(shared)},revision=revision+1 WHERE singleton`;
  // Keep older server revisions from inserting personal branches into team storage.
  await tx`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE
    conrelid='worktracker.workspace'::regclass AND conname='worktracker_team_goals') THEN
    ALTER TABLE worktracker.workspace ADD CONSTRAINT worktracker_team_goals CHECK
    (NOT jsonb_path_exists(content, '$.goals[*] ? (@.scope != "Team")')); END IF; END $$`;
}
