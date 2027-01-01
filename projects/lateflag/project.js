export default {
  slug: 'lateflag',
  name: 'lateflag',
  tagline: 'Applies one admission policy to a fixture of scans, then syncs the scanner journals.',
  repo: 'singhsamjot/lateflag',
  language: 'Python',
  stack: ['Python 3.10', 'JSON fixtures', 'GitHub Actions'],
  links: [
    { label: 'Source code', href: 'https://github.com/singhsamjot/lateflag' },
    { label: 'README', href: 'https://github.com/singhsamjot/lateflag#readme' },
    { label: 'Limits of this version', href: 'https://github.com/singhsamjot/lateflag#limits-of-this-version' },
  ],

  problem:
    'Two disconnected scanners can both admit the same ticket. Each device only knows its own journal. A later sync can print that the duplicate happened. It cannot undo an admission that already took place.',
  approach: [
    'lateflag is a local command. It applies one admission policy to a fixture and then syncs scanner journals. For each scan it prints admit or refuse and the reason. After the sync it prints a conflict when more than one scanner admitted the same ticket, and it says that each admission already happened.',
    'A fixture can change a scanner\'s reachability. A reconnect uploads local admissions and does not reverse them. A still-disconnected scanner can still admit the same ticket. The final sync still only reports that each admission already happened. Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. Assigned-gate policy reduces cross-gate risk and does not make admission unique. Strict online refuses when the authority is unreachable. The idea is not new. This is not a door app and has not been used at a real event.',
  ],
  limits: [
    'The idea is not new. This is not a door app and has not been used at a real event. Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. Assigned-gate policy reduces cross-gate risk and does not make admission unique. Strict online refuses when the authority is unreachable. A fixture can change a scanner\'s reachability. A reconnect uploads local admissions and does not reverse them. A still-disconnected scanner can still admit the same ticket. The final sync still only reports that each admission already happened.',
  ],
  summary: [
    'Two disconnected scanners can both admit the same ticket. Each device only knows its own journal. A later sync can print that the duplicate happened. It cannot undo an admission that already took place.',
    'lateflag is a local command. It applies one admission policy to a fixture and then syncs scanner journals. For each scan it prints admit or refuse and the reason. After the sync it prints a conflict when more than one scanner admitted the same ticket, and it says that each admission already happened. A fixture can change a scanner\'s reachability. A reconnect uploads local admissions and does not reverse them. A still-disconnected scanner can still admit the same ticket. The final sync still only reports that each admission already happened. Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. Assigned-gate policy reduces cross-gate risk and does not make admission unique. Strict online refuses when the authority is unreachable. The idea is not new. This is not a door app and has not been used at a real event.',
  ],
  command: [
    'git clone https://github.com/singhsamjot/lateflag.git',
    'cd lateflag',
    'python3 -m lateflag demo',
  ],
  decisions: [
    {
      title: 'One policy, then a journal sync',
      text: 'The command applies one admission policy to the ordered scans in a fixture. Each scanner keeps a journal. A second step syncs those journals and prints conflicts. A conflict names the ticket, the scanners, and that each admission already happened.',
    },
    {
      title: 'A conflict report is not prevention',
      text: 'Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. The report does not say that a later scan was undone.',
    },
    {
      title: 'A reconnect uploads local admissions',
      text: 'A fixture can change a scanner\'s reachability. A reconnect uploads local admissions and does not reverse them. A still-disconnected scanner can still admit the same ticket. The final sync still only reports that each admission already happened.',
    },
    {
      title: 'Assignment does not make admission unique',
      text: 'Assigned-gate policy reduces cross-gate risk and does not make admission unique. Two disconnected scanners at the same assigned gate can still both admit the ticket. Strict online refuses when the authority is unreachable, and no admission is recorded.',
    },
    {
      title: 'Open about its limits',
      text: 'The idea is not new. This is not a door app and has not been used at a real event. Unrestricted disconnected scanners cannot guarantee one admission. Synchronization cannot reverse a physical admission. Assigned-gate policy reduces cross-gate risk and does not make admission unique. Strict online refuses when the authority is unreachable. A fixture can change a scanner\'s reachability. A reconnect uploads local admissions and does not reverse them. A still-disconnected scanner can still admit the same ticket. The final sync still only reports that each admission already happened.',
    },
  ],
};
