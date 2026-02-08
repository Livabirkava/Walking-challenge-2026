import React, { useState, useEffect } from 'react';
import { Calendar, Users, X } from 'lucide-react';

// ----- CONSTANTS & PHASE INFO ------------------------------------------------

const ADMIN_CODE = 'walkingadmin';

// Phase datumi uz 2026:
// Phase 1: 12–30 Jan 2026 (darba dienas: Mon–Fri)
// Phase 2: 2–27 Feb 2026 (darba dienas)
// Phase 3: 2–31 Mar 2026 (darba dienas)

const PHASES = {
  1: {
    name: 'Phase 1',
    startDate: new Date(2026, 0, 12), // Jan 12
    endDate: new Date(2026, 0, 30), // Jan 30
    workdaysCount: 15, // janvāris 12–30: 15 darba dienas (Mon–Fri)
  },
  2: {
    name: 'Phase 2',
    startDate: new Date(2026, 1, 2), // Feb 2
    endDate: new Date(2026, 1, 27), // Feb 27
    workdaysCount: 18, // februāris 2–27: 18 darba dienas
  },
  3: {
    name: 'Phase 3',
    startDate: new Date(2026, 2, 2), // Mar 2
    endDate: new Date(2026, 2, 31), // Mar 31
    workdaysCount: 19, // marts 2–31: 19 darba dienas
  },
};

// Raw team data (fallback, ja sheets nestrādā)
const INITIAL_TEAMS = [
  {
    id: 1,
    name: 'Squad 1',
    members: [
      'Līva Birkava',
      'Oskars Zvingulis',
      'Helvijs Leja',
      'Kerena Ansone',
      'Valērija Ecina',
      'Iveta Zālīte',
      'Jānis Ārgalis',
      'Raimonds Prieditis',
    ],
  },
  {
    id: 2,
    name: 'Squad 2',
    members: [
      'Zlata Daškeviča',
      'Inga Priedīte',
      'Aksels Trulis',
      'Rihards Liepa',
      'Vita Jekabsone',
      'Sandis Mežaraups',
      'Emils Ronis',
      'Zane Jakobsone',
    ],
  },
  {
    id: 3,
    name: 'Squad 3',
    members: [
      'Liene Dobele',
      'Krists Andersons',
      'Alise Linda Valdheima',
      'Gints Turlajs',
      'Elizabete Akona',
      'Jānis Trēgers',
      'Edvards Broders',
      'Robins Reins',
      'Markuss Brieze',
    ],
  },
  {
    id: 4,
    name: 'Squad 4',
    members: [
      'Anita',
      'Andris',
      'Viktors',
      'Jahid',
      'Aigars',
      'Erik B.',
      'Ēriks',
      'Ralfs',
      'Alla',
    ],
  },
  {
    id: 5,
    name: 'Squad 5',
    members: [
      'Janis Vedla',
      'Mikus Straumens',
      'Laila Pastare',
      'Linda Bondare',
      'Arturs Dukalskis',
      'Alberts Levics',
      'Petra Baiba Olehno',
      'Māris Punenovs',
    ],
  },
  {
    id: 6,
    name: 'Squad 6',
    members: [
      'Alic Merlivat',
      'Romans Kartasovs',
      'Martins Mozga',
      'Maris Nelsons',
      'Matvei Medvedev',
      'Adrians Piliksers',
      'Juris Lebedoks',
      'Dāvis Reinis',
      'Karlis Kalds',
    ],
  },
  {
    id: 7,
    name: 'Squad 7',
    members: [
      'Alyona Matvejeva',
      'Jānis Strapcāns',
      'Inese Tīkmane',
      'Zanda Rasa',
      'Inga Kononova',
      'Inga Basikirska',
      'Sandra Smalina',
      'Guntars Nemiro',
      'Destane Dagnija Sandberga',
    ],
  },
  {
    id: 8,
    name: 'Squad 8',
    members: ['Jēkabs', 'Carloss', 'Marta', 'Victoria', 'Normunds', 'Kristīne', 'Markuss', 'Ivo'],
  },
  {
    id: 9,
    name: 'Squad 9',
    members: [
      'Jurita Brunava',
      'Agnese Misāne',
      'Nils Ozols',
      'Aivis Brutans',
      'Deniss Vigovskis',
      'Artis Steinerts',
      'Rolands Silins',
    ],
  },
];

// ----- HELPERS ---------------------------------------------------------------

// "Līva Birkava" -> "Līva B."
const shortenName = (name) => {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return name;
  const [first, ...rest] = parts;
  const lastInitial = rest[rest.length - 1]?.[0] ?? '';
  return `${first} ${lastInitial}.`;
};

const buildInitialTeams = () =>
  INITIAL_TEAMS.map((team) => ({
    ...team,
    members: team.members.map((name, index) => ({
      id: `${team.id}-${index}`,
      name,
      habits: { phase1: 0, phase2: 0, phase3: 0 },
    })),
  }));

const calculateStats = (team, phaseKey) => {
  const phaseNum = parseInt(phaseKey.replace('phase', ''));
  const totalPossible = team.members.length * PHASES[phaseNum].workdaysCount;
  const completed = team.members.reduce(
    (sum, m) => sum + (parseInt(m.habits[phaseKey], 10) || 0),
    0
  );
  return {
    completed,
    total: totalPossible,
    percentage: totalPossible ? Math.round((completed / totalPossible) * 100) : 0,
  };
};

// localStorage helpers
const STORAGE_KEY = 'walking_challenge_2026_teams';

const loadTeamsFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load from localStorage:', e);
  }
  return buildInitialTeams();
};

const saveTeamsToStorage = (teams) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
};

// Konvertē Google Sheet rindas uz mūsu `teams` struktūru
// Sagaidām, ka pirmajā rindā sheetā ir headeri: Squad | Name | 1 | 2 | 3
const transformSheetRows = (rows) => {
  if (!Array.isArray(rows)) return buildInitialTeams();

  const groups = {};

  rows.forEach((row) => {
    // headeri tieši tādi paši, kā sheetā
    const squad = row['Squad'] || row['squad'];
    const name = row['Name'] || row['name'];

    if (!squad || !name) return; // ignorē tukšās rindas

    if (!groups[squad]) groups[squad] = [];

    groups[squad].push({
      id: `${squad}-${name}`,
      name,
      habits: {
        phase1: Number(row['1']) || 0,
        phase2: Number(row['2']) || 0,
        phase3: Number(row['3']) || 0,
      },
    });
  });

  const squadNames = Object.keys(groups);
  if (!squadNames.length) return buildInitialTeams();

  return squadNames.map((squadName, index) => ({
    id: index + 1,
    name: squadName,
    members: groups[squadName],
  }));
};

// Reusable member table
const MemberTable = ({ team, phaseKey, isAdmin, onChange }) => {
  const phaseNum = parseInt(phaseKey.replace('phase', ''));
  const maxValue = PHASES[phaseNum].workdaysCount;

  if (!team || !team.members.length) {
    return (
      <div className="text-center py-16 text-slate-400">
        <div className="w-12 h-12 mx-auto mb-3 border border-slate-300 flex items-center justify-center">
          <Users className="w-6 h-6" />
        </div>
        <p className="text-sm">Nav dalībnieku</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
              Participant
            </th>
            <th className="text-center py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
              Phase
            </th>
          </tr>
        </thead>
        <tbody>
          {team.members.map((member) => {
            const result = parseInt(member.habits[phaseKey], 10) || 0;
            const percentage = Math.round((result / maxValue) * 100);

            return (
              <tr key={member.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="py-3 px-4">
                  <span className="text-slate-900">{shortenName(member.name)}</span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="0"
                      max={maxValue}
                      value={result}
                      disabled={!isAdmin}
                      onChange={(e) => onChange(team.id, member.id, parseInt(e.target.value, 10))}
                      className={`w-16 text-center bg-transparent outline-none border-0 text-slate-900 text-sm ${
                        isAdmin ? 'focus:ring-0' : 'cursor-not-allowed text-slate-400'
                      }`}
                    />
                    <div className="flex-1 h-1 bg-slate-100">
                      <div
                        className="h-1 bg-sky-500 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-slate-600 text-sm min-w-[4ch]">/ {maxValue}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// Helper for colored calendar days
const phaseDayClass = (variant) => {
  switch (variant) {
    case 'p1':
      return 'py-1 rounded bg-blue-200 text-blue-900 font-medium';
    case 'p2':
      return 'py-1 rounded bg-purple-200 text-purple-900 font-medium';
    case 'p3':
      return 'py-1 rounded bg-green-200 text-green-900 font-medium';
    case 'muted':
      return 'text-slate-300';
    default:
      return 'py-1';
  }
};

const WeekdayHeaderRow = () => (
  <>
    {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => (
      <div key={d} className="text-slate-400 font-medium text-center text-xs">
        {d}
      </div>
    ))}
  </>
);

// ----- MAIN COMPONENT --------------------------------------------------------

export default function HabitTracker() {
  const [teams, setTeams] = useState([]);
  const [currentPhase, setCurrentPhase] = useState(1);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [showIndividualRanking, setShowIndividualRanking] = useState(false);
  const [showTop3, setShowTop3] = useState(false);
  const [filterPhaseRanking, setFilterPhaseRanking] = useState(null); // null = all, 1/2/3 = specific

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminInput, setAdminInput] = useState('');
  const [showAdminModal, setShowAdminModal] = useState(false);

  const phaseKey = `phase${currentPhase}`;

  // --- Data init: Load from localStorage
  useEffect(() => {
    const loaded = loadTeamsFromStorage();
    setTeams(loaded);
  }, []);

  // --- Save to localStorage whenever teams change
  useEffect(() => {
    if (teams.length > 0) {
      saveTeamsToStorage(teams);
    }
  }, [teams]);

  // --- Admin handling ---
  const handleAdminSubmit = (e) => {
    e.preventDefault();
    if (adminInput.trim() === ADMIN_CODE) {
      setIsAdmin(true);
      setShowAdminModal(false);
      setAdminInput('');
    } else {
      alert('Wrong admin code');
    }
  };

  // --- Helpers for stats & rankings ---

  const updateMemberResult = (teamId, memberId, value) => {
    if (!isAdmin) return;
    const phaseNum = parseInt(phaseKey.replace('phase', ''));
    const safe = Math.min(PHASES[phaseNum].workdaysCount, Math.max(0, value || 0));

    setTeams((prev) =>
      prev.map((team) =>
        team.id === teamId
          ? {
              ...team,
              members: team.members.map((m) =>
                m.id === memberId
                  ? {
                      ...m,
                      habits: {
                        ...m.habits,
                        [phaseKey]: safe,
                      },
                    }
                  : m
              ),
            }
          : team
      )
    );
  };

  const getIndividualRankingData = (phaseFilter) => {
    const all = [];
    teams.forEach((team) => {
      team.members.forEach((member) => {
        const p1 = parseInt(member.habits.phase1, 10) || 0;
        const p2 = parseInt(member.habits.phase2, 10) || 0;
        const p3 = parseInt(member.habits.phase3, 10) || 0;

        if (phaseFilter === null) {
          // All phases – sum
          all.push({
            ...member,
            teamName: team.name,
            phase1: p1,
            phase2: p2,
            phase3: p3,
            total: p1 + p2 + p3,
            displayValue: p1 + p2 + p3,
          });
        } else {
          // Specific phase
          const phaseKey = `phase${phaseFilter}`;
          const value = parseInt(member.habits[phaseKey], 10) || 0;
          all.push({
            ...member,
            teamName: team.name,
            phase1: p1,
            phase2: p2,
            phase3: p3,
            total: p1 + p2 + p3,
            displayValue: value,
            specificPhase: phaseFilter,
          });
        }
      });
    });

    // Sort by displayValue descending
    return all.sort((a, b) => b.displayValue - a.displayValue);
  };

  const getTop3ByPhase = (phase) => {
    const key = `phase${phase}`;
    return teams
      .map((team) => ({
        ...team,
        stats: calculateStats(team, key),
      }))
      .sort((a, b) => b.stats.completed - a.stats.completed)
      .slice(0, 3);
  };

  // Get Top 3 individuals per phase
  const getTop3IndividualsByPhase = (phase) => {
    const all = [];
    teams.forEach((team) => {
      team.members.forEach((member) => {
        const p1 = parseInt(member.habits.phase1, 10) || 0;
        const p2 = parseInt(member.habits.phase2, 10) || 0;
        const p3 = parseInt(member.habits.phase3, 10) || 0;
        const phaseValue =
          phase === 1 ? p1 : phase === 2 ? p2 : p3;
        all.push({
          ...member,
          teamName: team.name,
          phaseValue,
        });
      });
    });
    return all
      .sort((a, b) => b.phaseValue - a.phaseValue)
      .slice(0, 3);
  };

  // --- UI -------

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* TITLE */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Walking Challenge 2026</h1>
          <p className="text-sm text-slate-500 mt-1">v2 – Track your steps, conquer the phases</p>
        </div>

        {/* CALENDAR */}
        <div className="bg-white border border-slate-200 p-6 md:p-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-6">Challenge Phases</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {/* Phase 1: January */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-lg font-semibold text-slate-900">January 2026</h3>
                <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-900">
                  Phase 1
                </span>
              </div>
              <div className="text-xs text-slate-500 mb-2">Jan 12 – Jan 30 (15 workdays)</div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                <WeekdayHeaderRow />

                {/* 29–31 prev month + 1–5 */}
                <div className={phaseDayClass('muted')}>29</div>
                <div className={phaseDayClass('muted')}>30</div>
                <div className={phaseDayClass('muted')}>31</div>
                <div className={phaseDayClass()}>1</div>
                <div className={phaseDayClass()}>2</div>
                <div className={phaseDayClass()}>3</div>
                <div className={phaseDayClass()}>4</div>

                {/* 6–12 */}
                {[5, 6, 7, 8, 9, 10, 11].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* Phase 1 start: 12–16 (Mon–Fri) */}
                {[12, 13, 14, 15, 16].map((d) => (
                  <div key={d} className={phaseDayClass('p1')}>
                    {d}
                  </div>
                ))}
                {/* 17–18 Sat–Sun */}
                {[17, 18].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 19–23 (Mon–Fri) */}
                {[19, 20, 21, 22, 23].map((d) => (
                  <div key={d} className={phaseDayClass('p1')}>
                    {d}
                  </div>
                ))}
                {/* 24–25 Sat–Sun */}
                {[24, 25].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 26–30 (Mon–Fri) */}
                {[26, 27, 28, 29, 30].map((d) => (
                  <div key={d} className={phaseDayClass('p1')}>
                    {d}
                  </div>
                ))}
                {/* 31 Sat */}
                <div className={phaseDayClass()}>31</div>
              </div>
            </div>

            {/* Phase 2: February */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-lg font-semibold text-slate-900">February 2026</h3>
                <span className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-900">
                  Phase 2
                </span>
              </div>
              <div className="text-xs text-slate-500 mb-2">Feb 2 – Feb 27 (18 workdays)</div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                <WeekdayHeaderRow />

                {/* 26–31 from Jan */}
                {[26, 27, 28, 29, 30].map((d) => (
                  <div key={`jan-${d}`} className={phaseDayClass('muted')}>
                    {d}
                  </div>
                ))}
                {/* 31 Sat */}
                <div className={phaseDayClass('muted')}>31</div>
                {/* 1 Sun */}
                <div className={phaseDayClass()}>1</div>

                {/* Phase 2 start: 2–6 (Mon–Fri) */}
                {[2, 3, 4, 5, 6].map((d) => (
                  <div key={d} className={phaseDayClass('p2')}>
                    {d}
                  </div>
                ))}
                {/* 7–8 Sat–Sun */}
                {[7, 8].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 9–13 (Mon–Fri) */}
                {[9, 10, 11, 12, 13].map((d) => (
                  <div key={d} className={phaseDayClass('p2')}>
                    {d}
                  </div>
                ))}
                {/* 14–15 Sat–Sun */}
                {[14, 15].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 16–20 (Mon–Fri) */}
                {[16, 17, 18, 19, 20].map((d) => (
                  <div key={d} className={phaseDayClass('p2')}>
                    {d}
                  </div>
                ))}
                {/* 21–22 Sat–Sun */}
                {[21, 22].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 23–27 (Mon–Fri) */}
                {[23, 24, 25, 26, 27].map((d) => (
                  <div key={d} className={phaseDayClass('p2')}>
                    {d}
                  </div>
                ))}
                {/* 28 Sat */}
                <div className={phaseDayClass()}>28</div>
              </div>
            </div>

            {/* Phase 3: March */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-lg font-semibold text-slate-900">March 2026</h3>
                <span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-900">
                  Phase 3
                </span>
              </div>
              <div className="text-xs text-slate-500 mb-2">Mar 2 – Mar 31 (19 workdays)</div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                <WeekdayHeaderRow />

                {/* 23–28 from Feb */}
                {[23, 24, 25, 26, 27, 28].map((d) => (
                  <div key={`feb-${d}`} className={phaseDayClass('muted')}>
                    {d}
                  </div>
                ))}
                {/* 1 Sun */}
                <div className={phaseDayClass()}>1</div>

                {/* Phase 3 start: 2–6 (Mon–Fri) */}
                {[2, 3, 4, 5, 6].map((d) => (
                  <div key={d} className={phaseDayClass('p3')}>
                    {d}
                  </div>
                ))}
                {/* 7–8 Sat–Sun */}
                {[7, 8].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 9–13 (Mon–Fri) */}
                {[9, 10, 11, 12, 13].map((d) => (
                  <div key={d} className={phaseDayClass('p3')}>
                    {d}
                  </div>
                ))}
                {/* 14–15 Sat–Sun */}
                {[14, 15].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 16–20 (Mon–Fri) */}
                {[16, 17, 18, 19, 20].map((d) => (
                  <div key={d} className={phaseDayClass('p3')}>
                    {d}
                  </div>
                ))}
                {/* 21–22 Sat–Sun */}
                {[21, 22].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 23–27 (Mon–Fri) */}
                {[23, 24, 25, 26, 27].map((d) => (
                  <div key={d} className={phaseDayClass('p3')}>
                    {d}
                  </div>
                ))}
                {/* 28–29 Sat–Sun */}
                {[28, 29].map((d) => (
                  <div key={d} className={phaseDayClass()}>
                    {d}
                  </div>
                ))}

                {/* 30–31 (Mon–Tue) */}
                {[30, 31].map((d) => (
                  <div key={d} className={phaseDayClass('p3')}>
                    {d}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-blue-200" />
              <span>Phase 1</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-purple-200" />
              <span>Phase 2</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-4 h-4 rounded bg-green-200" />
              <span>Phase 3</span>
            </div>
          </div>
        </div>

        {/* HEADER + CONTROLS */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-4 h-4" />
              <span className="text-sm">{currentPhase}. phase</span>
            </div>

            <div className="flex flex-wrap gap-2 items-center mt-2 md:mt-0">
              {[1, 2, 3].map((phase) => {
                const isActive = currentPhase === phase && !showTop3 && !showIndividualRanking;
                return (
                  <button
                    key={phase}
                    onClick={() => {
                      setCurrentPhase(phase);
                      setShowTop3(false);
                      setShowIndividualRanking(false);
                      setFilterPhaseRanking(null);
                      setSelectedTeam(null);
                    }}
                    className={`px-4 py-2 text-sm font-medium border transition ${
                      isActive
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Phase {phase}
                  </button>
                );
              })}
              <button
                onClick={() => {
                  setShowTop3(true);
                  setShowIndividualRanking(false);
                  setSelectedTeam(null);
                }}
                className={`px-4 py-2 text-sm font-medium border transition ${
                  showTop3
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                TOP 3 Winners
              </button>
              <button
                onClick={() => {
                  setShowIndividualRanking(true);
                  setShowTop3(false);
                  setSelectedTeam(null);
                  setFilterPhaseRanking(null);
                }}
                className={`px-4 py-2 text-sm font-medium border transition ${
                  showIndividualRanking
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Individual Ranking
              </button>
            </div>
          </div>

          {/* Admin button on the right */}
          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="self-start md:self-auto px-3 py-2 text-xs font-medium border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50"
          >
            {isAdmin ? '✓ Admin' : 'Admin'}
          </button>
        </div>

        {/* TOP 3 WINNERS VIEW */}
        {showTop3 && (
          <div className="space-y-8">
            {[1, 2, 3].map((phase) => {
              const topTeams = getTop3ByPhase(phase);
              const topIndividuals = getTop3IndividualsByPhase(phase);

              return (
                <div key={phase} className="bg-white border border-slate-200 p-6">
                  <h2 className="text-sm uppercase tracking-wider text-slate-500 mb-6">
                    Phase {phase} Winners
                  </h2>

                  {/* Top 3 Teams */}
                  <div className="mb-8">
                    <h3 className="text-xs uppercase tracking-wider text-slate-400 mb-3">
                      Top 3 Teams
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      {topTeams.map((team, index) => (
                        <div key={team.id} className="p-4 border border-slate-200 bg-slate-50">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="text-xs text-slate-500 mb-1">#{index + 1}</div>
                              <div className="font-medium text-slate-900">{team.name}</div>
                              <div className="text-xs text-slate-500 mt-1">
                                {team.stats.completed}/{team.stats.total}
                              </div>
                            </div>
                            <div
                              className={`text-3xl font-semibold ${
                                index === 0 ? 'text-amber-600' : index === 1 ? 'text-slate-500' : 'text-orange-600'
                              }`}
                            >
                              {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top 3 Individuals */}
                  <div>
                    <h3 className="text-xs uppercase tracking-wider text-slate-400 mb-3">
                      Top 3 Individuals
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      {topIndividuals.map((individual, index) => (
                        <div key={individual.id} className="p-4 border border-slate-200 bg-slate-50">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <div className="text-xs text-slate-500 mb-1">#{index + 1}</div>
                              <div className="font-medium text-slate-900">
                                {shortenName(individual.name)}
                              </div>
                              <div className="text-xs text-slate-500 mt-1">{individual.teamName}</div>
                            </div>
                            <div
                              className={`text-3xl font-semibold ${
                                index === 0 ? 'text-amber-600' : index === 1 ? 'text-slate-500' : 'text-orange-600'
                              }`}
                            >
                              {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                            </div>
                          </div>
                          <div className="text-sm font-semibold text-slate-900">
                            {individual.phaseValue} days
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TEAMS OVERVIEW (buttons) when not top3 / individual */}
        {!showTop3 && !showIndividualRanking && (
          <div className="grid md:grid-cols-3 gap-3">
            {teams.map((team) => {
              const stats = calculateStats(team, phaseKey);
              const isSelected = selectedTeam === team.id;

              return (
                <button
                  key={team.id}
                  onClick={() => setSelectedTeam(isSelected ? null : team.id)}
                  className={`bg-white border p-4 text-left transition ${
                    isSelected ? 'border-slate-900' : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-slate-900">{team.name}</h3>
                    <span className="text-xs text-slate-500">{team.members.length}/9</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1 bg-slate-100">
                      <div
                        className="h-1 bg-sky-500 transition-all"
                        style={{ width: `${stats.percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-slate-600 min-w-[3ch]">
                      {stats.completed}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* SELECTED TEAM DETAIL */}
        {selectedTeam && !showTop3 && !showIndividualRanking && (
          <div className="bg-white border border-slate-200 p-6">
            {(() => {
              const team = teams.find((t) => t.id === selectedTeam);
              if (!team) return null;
              return (
                <>
                  <h2 className="text-lg font-medium text-slate-900 mb-6">{team.name}</h2>
                  <MemberTable
                    team={team}
                    phaseKey={phaseKey}
                    isAdmin={isAdmin}
                    onChange={updateMemberResult}
                  />
                </>
              );
            })()}
          </div>
        )}

        {/* ALL TEAMS TABLE VIEW (no team selected, no rankings) */}
        {!selectedTeam && !showTop3 && !showIndividualRanking && (
          <div className="space-y-6">
            {teams.map((team) => (
              <div key={team.id} className="bg-white border border-slate-200">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="text-base font-medium text-slate-900">{team.name}</h3>
                </div>
                <div className="p-6">
                  <MemberTable
                    team={team}
                    phaseKey={phaseKey}
                    isAdmin={isAdmin}
                    onChange={updateMemberResult}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* INDIVIDUAL RANKING VIEW */}
        {showIndividualRanking && (
          <div className="bg-white border border-slate-200 p-6 md:p-8">
            <div className="mb-6">
              <h2 className="text-lg font-medium text-slate-900 mb-4">Individual Ranking</h2>

              {/* Phase filter buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilterPhaseRanking(null)}
                  className={`px-3 py-2 text-sm font-medium border rounded transition ${
                    filterPhaseRanking === null
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  All Phases
                </button>
                {[1, 2, 3].map((phase) => (
                  <button
                    key={phase}
                    onClick={() => setFilterPhaseRanking(phase)}
                    className={`px-3 py-2 text-sm font-medium border rounded transition ${
                      filterPhaseRanking === phase
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Phase {phase}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="w-16 text-left py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
                      Place
                    </th>
                    <th className="text-left py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
                      Participant
                    </th>
                    <th className="text-center py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
                      Squad
                    </th>
                    {filterPhaseRanking === null && (
                      <>
                        <th className="text-center py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
                          Phase 1
                        </th>
                        <th className="text-center py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
                          Phase 2
                        </th>
                        <th className="text-center py-3 px-4 text-xs uppercase tracking-wider text-slate-500">
                          Phase 3
                        </th>
                      </>
                    )}
                    <th
                      className={`text-center py-3 px-4 text-xs uppercase tracking-wider text-slate-900 bg-slate-50 ${
                        filterPhaseRanking === null ? 'font-medium' : ''
                      }`}
                    >
                      {filterPhaseRanking === null
                        ? 'Total'
                        : `Phase ${filterPhaseRanking}`}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getIndividualRankingData(filterPhaseRanking).map((member, index) => (
                    <tr
                      key={member.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="py-3 px-4">
                        <span
                          className={`text-sm font-medium ${
                            index === 0
                              ? 'text-amber-600'
                              : index === 1
                              ? 'text-slate-500'
                              : index === 2
                              ? 'text-orange-600'
                              : 'text-slate-400'
                          }`}
                        >
                          #{index + 1}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-slate-900">{shortenName(member.name)}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-xs font-medium text-slate-600">
                          {member.teamName.replace('Squad ', 'S')}
                        </span>
                      </td>
                      {filterPhaseRanking === null && (
                        <>
                          <td className="py-3 px-4 text-center">{member.phase1}/{PHASES[1].workdaysCount}</td>
                          <td className="py-3 px-4 text-center">{member.phase2}/{PHASES[2].workdaysCount}</td>
                          <td className="py-3 px-4 text-center">{member.phase3}/{PHASES[3].workdaysCount}</td>
                        </>
                      )}
                      <td className="py-3 px-4 text-center bg-slate-50">
                        <span className="font-semibold text-slate-900">
                          {member.displayValue}/
                          {filterPhaseRanking === null
                            ? PHASES[1].workdaysCount +
                              PHASES[2].workdaysCount +
                              PHASES[3].workdaysCount
                            : PHASES[filterPhaseRanking].workdaysCount}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ADMIN MODAL */}
        {showAdminModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-xs p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-slate-900">Admin access</h3>
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Enter admin code to enable editing. Without admin mode, fields are view-only.
              </p>
              <form onSubmit={handleAdminSubmit} className="space-y-3">
                <input
                  type="password"
                  value={adminInput}
                  onChange={(e) => setAdminInput(e.target.value)}
                  placeholder="Admin code"
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  className="w-full py-2 text-sm font-medium rounded bg-slate-900 text-white hover:bg-slate-800"
                >
                  Confirm
                </button>
              </form>
              {isAdmin && (
                <p className="text-[11px] text-emerald-600">
                  Admin mode is active – you can edit numbers.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
