export default {
  slug: 'writemark',
  name: 'writemark',
  tagline: 'Lets a session read its own write from a PostgreSQL replica, or falls back to the primary.',
  repo: 'singhsamjot/writemark',
  language: 'Java',
  stack: ['Java 17', 'JDBC', 'PostgreSQL', 'Maven', 'Docker', 'GitHub Actions'],
  links: [
    { label: 'Source code', href: 'https://github.com/singhsamjot/writemark' },
    { label: 'README', href: 'https://github.com/singhsamjot/writemark#readme' },
    { label: 'Limits of this version', href: 'https://github.com/singhsamjot/writemark#limits-of-this-version' },
  ],

  problem:
    'Asynchronous replicas lag. A session that writes and then reads can miss its own write if the read lands on a replica that has not replayed that write yet.',
  approach: [
    'writemark is a JDBC library for services that already keep a primary pool and a replica pool. The idea is not new. The list below is what a later read does.',
  ],
  findings: [
    {
      title: 'Results',
      items: [
        { name: 'After a commit', text: 'After a commit it records the primary write position.' },
        { name: 'Before a read', text: 'Before a later read it waits until a replica has replayed that position, and checks that the replica is the same cluster on the same timeline.' },
        { name: 'Fallback', text: 'Otherwise the read goes to the primary.' },
        { name: 'Tested versions', text: 'It has been tested against local PostgreSQL 18.7 and 19.0, not in production. It is not published to Maven Central.' },
      ],
    },
  ],
  limits: [
    'The idea is not new. This version gives read-your-writes for the session that holds the position. It has been tested against local PostgreSQL 18.7 and 19.0, not in production, and it is not published to Maven Central.',
  ],
  summary: [
    'Asynchronous replicas lag. A session that writes and then reads can miss its own write if the read lands on a replica that has not replayed that write yet.',
    'writemark is a JDBC library for services that already keep a primary pool and a replica pool. After a commit it records the primary write position. Before a later read it waits until a replica has replayed that position, checks that the replica is the same cluster on the same timeline, and otherwise reads from the primary. The idea is not new. It has been tested against local PostgreSQL 18.7 and 19.0, not in production. It is not published to Maven Central.',
  ],
  command: [
    'git clone https://github.com/singhsamjot/writemark.git',
    'cd writemark',
    'mvn -q -DskipTests package',
  ],
  decisions: [
    {
      title: 'The application keeps its connections',
      text: 'writemark records a write position after commit and decides whether a later read may use a replica. The application opens the pools and runs the SQL.',
    },
    {
      title: 'Wait, then check the replica',
      text: 'On PostgreSQL 19 it waits for the replica to replay the write. On PostgreSQL 15 through 18 it polls the replay position. A successful wait is not enough: the replica also has to still be the same cluster on the same timeline.',
    },
    {
      title: 'Uncertain reads go to the primary',
      text: 'If the wait times out, the replica is not in recovery, the timeline changed, the connection already holds a lock, or the state is unclear, the read uses the primary.',
    },
    {
      title: 'Open about its limits',
      text: 'The idea is not new. This version gives read-your-writes for the session that holds the position. It has been tested against local PostgreSQL 18.7 and 19.0, not in production, and it is not published to Maven Central.',
    },
  ],
};
