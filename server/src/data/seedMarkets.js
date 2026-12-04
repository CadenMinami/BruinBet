// sample markets for npm run seed, add or remove whatever
// category has to be one of the ones in models/Market.js
// closesInHours = how long after seeding it closes
// closesSoon = closes a few min after seeding so we can demo close + settle
// closesAt = when a real game starts (Pacific time), used instead of closesInHours
// odds = payout for each outcome, same order as outcomes (2.0 if left out)
// winner = the game already happened, so the seed settles it
// bets = [username, outcome, B-Coins] placed by the other sample users
// comments = [username, text, how many hours before seeding it was posted]
const markets = [
    // demo markets
    {
        question: "Will De Neve serve chicken tenders at dinner tonight?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        closesSoon: true,
    },
    /* [GenAI Use] Prompt: Make sample markets for npm run seed with the fields our market model needs.
    ucla D1 sports, IM sports and dining halls. Heres the first market as an example:
    {
        question: "Will De Neve serve chicken tenders at dinner tonight?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        closesInHours: 12,
    },
    (attached design doc/user stories as an attachment)
    [GenAI Use] Reflection: I copied over around 20, some for each category. I changed the IM 3v3 and 
    de neve to closesSoon so the demo has 2 markets that close a few min after seeding. I then ran
    npm run seed and it added 20 markets and listed the 2 closing soon.
    [GenAI Use] LLM Response Start*/
    {
        question: "Will the IM 3v3 basketball final tonight go to overtime?",
        category: "IM Sports",
        outcomes: ["Yes", "No"],
        closesSoon: true,
    },

    // IM sports
    {
        question: "IM Flag Football: championship winner",
        category: "IM Sports",
        outcomes: ["Hedrick Hustlers", "Sproul Sprinters", "Rieber Raiders", "De Neve Dawgs"],
        odds: [2.5, 3.33, 5.0, 10.0],
        closesInHours: 5 * 24,
        bets: [
            ["rieberriley", "Rieber Raiders", 75],
            ["hedrickhana", "Hedrick Hustlers", 100],
        ],
        comments: [
            ["rieberriley", "rieber raiders undefeated. put respect on the name", 28],
            ["hedrickhana", "the hustlers beat you by 3 touchdowns in week 4", 25],
        ],
    },
    {
        question: "IM Co-Rec Soccer Final: decided by penalty kicks?",
        category: "IM Sports",
        outcomes: ["Yes", "No"],
        odds: [4.0, 1.33],
        closesInHours: 4 * 24,
    },
    {
        question: "IM Co-Rec Volleyball Final: Sproul Spikers vs. Hedrick Hitters",
        category: "IM Sports",
        outcomes: ["Sproul Spikers", "Hedrick Hitters"],
        odds: [1.82, 2.22],
        closesInHours: 10 * 24,
        bets: [["covelcam", "Sproul Spikers", 40]],
    },
    {
        question: "IM Dodgeball Tournament (Sunday): winner",
        category: "IM Sports",
        outcomes: ["Engineering", "North Campus", "South Campus"],
        odds: [3.33, 2.5, 3.33],
        closesInHours: 2 * 24,
        bets: [["boelterbea", "Engineering", 60]],
    },
    {
        question: "IM Pickleball Doubles: top seed wins the bracket?",
        category: "IM Sports",
        outcomes: ["Yes", "No"],
        odds: [1.67, 2.5],
        closesInHours: 3 * 24,
    },

    // dining
    {
        question: "Which dining hall will serve orange chicken first this week?",
        category: "Dining",
        outcomes: ["De Neve", "Bruin Plate", "Epicuria at Covel", "Feast at Rieber"],
        odds: [3.33, 10.0, 5.0, 2.5],
        closesInHours: 5 * 24,
        bets: [
            ["sproulsam", "Feast at Rieber", 50],
            ["hedrickhana", "De Neve", 40],
            ["kallie", "Bruin Plate", 20],
        ],
        comments: [
            ["hedrickhana", "feast had it twice last week, it's not even close", 18],
            ["sproulsam", "de neve is the sleeper pick", 7],
            ["boelterbea", "bruin plate serving orange chicken would be a plot twist", 3],
            ["kallie", "bruin plate at 10x is a lottery ticket and i bought one", 2],
        ],
    },
    {
        question: "Will Rendezvous have birria tacos on the menu on Monday?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        odds: [2.22, 1.82],
        closesInHours: 2 * 24,
    },
    {
        question: "Will Epicuria have a lamb dish on the dinner menu tomorrow?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        odds: [1.67, 2.5],
        closesInHours: 24,
    },
    {
        question: "Will Bruin Plate serve salmon at dinner this Sunday?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        odds: [1.54, 2.86],
        closesInHours: 2 * 24,
        bets: [["powellpat", "Yes", 25]],
    },
    {
        question: "Will De Neve serve pizza at late night every night of finals week?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        odds: [2.86, 1.54],
        closesInHours: 20 * 24,
        comments: [["covelcam", "late night pizza is the only reason i survive finals", 8]],
    },
    {
        question: "Will Feast at Rieber serve dumplings at dinner this week?",
        category: "Dining",
        outcomes: ["Yes", "No"],
        odds: [1.25, 5.0],
        closesInHours: 6 * 24,
        bets: [["kerckhoffkai", "Yes", 80]],
    },
    //[GenAI Use] LLM Response End

    // D1 sports that already happened, so they're settled
    {
        question: "Football: USC at UCLA (Rose Bowl)",
        category: "D1 Sports",
        outcomes: ["USC", "UCLA"],
        odds: [2.5, 1.67],
        closesAt: "2026-11-28T12:30:00-08:00",
        winner: "USC",
        bets: [
            ["joebruin", "UCLA", 100],
            ["caden", "USC", 100],
            ["haruto", "UCLA", 50],
            ["aadarsh", "USC", 80],
            ["juhn", "UCLA", 120],
            ["westwoodwes", "UCLA", 200],
            ["sproulsam", "USC", 150],
            ["hedrickhana", "UCLA", 250],
            ["rieberriley", "USC", 100],
            ["kerckhoffkai", "UCLA", 100],
            ["pauleyfan", "UCLA", 150],
            ["covelcam", "USC", 50],
        ],
        comments: [
            ["rieberriley", "called it. the victory bell is going back to usc", 110],
            ["hedrickhana", "45-10 at the rose bowl. i need a minute", 109],
            ["westwoodwes", "lost 200 b-coins and my will to live", 105],
            ["caden", "told you guys. usc at 2.5x was the play", 102],
            ["joebruin", "bet on ucla with my heart instead of my head", 100],
            ["kerckhoffkai", "we were ranked 10th, how does this happen", 90],
        ],
    },
    {
        question: "Men's Basketball: UCLA vs. Saint Mary's (San Diego)",
        category: "D1 Sports",
        outcomes: ["UCLA", "Saint Mary's"],
        odds: [1.43, 3.33],
        closesAt: "2026-11-26T14:00:00-08:00",
        winner: "Saint Mary's",
        bets: [
            ["joebruin", "Saint Mary's", 60],
            ["caden", "UCLA", 150],
            ["kallie", "Saint Mary's", 40],
            ["boelterbea", "UCLA", 200],
            ["powellpat", "Saint Mary's", 75],
            ["sproulsam", "UCLA", 100],
            ["pauleyfan", "UCLA", 100],
        ],
        comments: [
            ["powellpat", "saint mary's at 3.33x was free money", 150],
            ["boelterbea", "never betting on a thanksgiving game again", 148],
            ["joebruin", "told everyone at thanksgiving to take saint mary's", 146],
        ],
    },
    {
        question: "Men's Basketball: Oregon at UCLA, UCLA total points",
        category: "D1 Sports",
        outcomes: ["Over 84.5", "Under 84.5"],
        odds: [2.22, 1.82],
        closesAt: "2026-12-01T19:00:00-08:00",
        winner: "Over 84.5",
        bets: [
            ["joebruin", "Over 84.5", 100],
            ["caden", "Over 84.5", 100],
            ["kallie", "Over 84.5", 60],
            ["juhn", "Over 84.5", 50],
            ["covelcam", "Over 84.5", 120],
            ["westwoodwes", "Under 84.5", 100],
            ["pauleyfan", "Over 84.5", 50],
            ["rieberriley", "Over 84.5", 80],
        ],
        comments: [["covelcam", "88 points. easy money", 40]],
    },
    {
        question: "Women's Basketball: Penn at UCLA, spread",
        category: "D1 Sports",
        outcomes: ["Penn +14.5", "UCLA -14.5"],
        odds: [2.22, 1.82],
        closesAt: "2026-11-29T14:00:00-08:00",
        winner: "Penn +14.5",
        bets: [
            ["joebruin", "Penn +14.5", 80],
            ["haruto", "Penn +14.5", 120],
            ["kallie", "UCLA -14.5", 50],
            ["aadarsh", "Penn +14.5", 60],
            ["juhn", "Penn +14.5", 100],
            ["hedrickhana", "UCLA -14.5", 100],
            ["kerckhoffkai", "Penn +14.5", 60],
            ["boelterbea", "UCLA -14.5", 50],
            ["powellpat", "Penn +14.5", 100],
        ],
        comments: [["kerckhoffkai", "won by 11. taking the points never misses", 90]],
    },

    // D1 sports coming up
    {
        question: "Football: UCLA to make the College Football Playoff?",
        category: "D1 Sports",
        outcomes: ["Yes", "No"],
        odds: [6.67, 1.18],
        // before saturday's conference title games
        closesAt: "2026-12-05T09:00:00-08:00",
        bets: [
            ["rieberriley", "Yes", 20],
            ["haruto", "No", 100],
            ["boelterbea", "No", 200],
            ["westwoodwes", "Yes", 30],
        ],
        comments: [
            ["boelterbea", "after the usc game? no shot", 40],
            ["rieberriley", "10-2 and we won at oregon. 6.67x is worth a small bet", 33],
            ["westwoodwes", "we need indiana and oregon to lose saturday lol", 10],
        ],
    },
    {
        question: "Men's Basketball: UCLA vs. Gonzaga (Honda Center)",
        category: "D1 Sports",
        outcomes: ["UCLA", "Gonzaga"],
        odds: [2.04, 1.96],
        closesAt: "2026-12-05T20:30:00-08:00",
        bets: [
            ["joebruin", "UCLA", 150],
            ["haruto", "Gonzaga", 100],
            ["juhn", "UCLA", 100],
            ["westwoodwes", "UCLA", 100],
            ["sproulsam", "Gonzaga", 80],
            ["powellpat", "UCLA", 150],
            ["covelcam", "Gonzaga", 60],
        ],
        comments: [
            ["sproulsam", "gonzaga always shows up in december", 20],
            ["westwoodwes", "we just put up 88 on oregon. ucla by double digits", 14],
            ["powellpat", "honda center is basically a home game for us", 6],
            ["haruto", "gonzaga by 5. fading the honda center hype", 12],
            ["juhn", "ucla by 8, calling it now", 9],
            ["joebruin", "150 on ucla. see everyone in anaheim", 4],
            ["covelcam", "anyone driving to anaheim saturday?", 2],
        ],
    },
    {
        question: "Women's Basketball: UCLA at Oregon",
        category: "D1 Sports",
        outcomes: ["UCLA", "Oregon"],
        odds: [1.33, 4.0],
        closesAt: "2026-12-06T15:00:00-08:00",
        bets: [
            ["hedrickhana", "UCLA", 100],
            ["kallie", "UCLA", 80],
            ["kerckhoffkai", "Oregon", 40],
        ],
    },
    {
        question: "Men's Basketball: UCLA at Washington, UCLA total points",
        category: "D1 Sports",
        outcomes: ["Over 77.5", "Under 77.5"],
        odds: [1.82, 2.22],
        closesAt: "2026-12-13T17:00:00-08:00",
        bets: [
            ["boelterbea", "Over 77.5", 60],
            ["aadarsh", "Over 77.5", 75],
        ],
    },
    {
        question: "Women's Basketball: UCLA vs. Duke (Phoenix)",
        category: "D1 Sports",
        outcomes: ["UCLA", "Duke"],
        odds: [1.61, 2.63],
        closesAt: "2026-12-16T16:00:00-08:00",
    },
    {
        question: "Men's Basketball: Quinnipiac at UCLA, spread",
        category: "D1 Sports",
        outcomes: ["Quinnipiac +19.5", "UCLA -19.5"],
        odds: [2.5, 1.67],
        closesAt: "2026-12-19T13:30:00-08:00",
    },
    {
        question: "Women's Basketball: UCLA vs. South Carolina (Las Vegas)",
        category: "D1 Sports",
        outcomes: ["UCLA", "South Carolina"],
        odds: [2.38, 1.72],
        closesAt: "2026-12-19T17:30:00-08:00",
        bets: [
            ["covelcam", "UCLA", 100],
            ["caden", "South Carolina", 100],
            ["juhn", "UCLA", 40],
            ["sproulsam", "South Carolina", 100],
            ["pauleyfan", "UCLA", 75],
        ],
        comments: [
            ["sproulsam", "it's south carolina. not touching ucla here", 30],
            ["covelcam", "8-0 and nobody is talking about us", 26],
        ],
    },
    {
        question: "Men's Basketball: San Diego State at UCLA",
        category: "D1 Sports",
        outcomes: ["San Diego State", "UCLA"],
        odds: [4.0, 1.33],
        closesAt: "2026-12-29T19:00:00-08:00",
    },

    // LA pro teams
    {
        question: "NBA: Lakers vs. Jazz",
        category: "Other",
        outcomes: ["Lakers", "Jazz"],
        odds: [1.28, 4.55],
        closesAt: "2026-12-10T19:00:00-08:00",
        bets: [
            ["kerckhoffkai", "Lakers", 150],
            ["joebruin", "Lakers", 50],
            ["aadarsh", "Lakers", 100],
        ],
        comments: [
            ["aadarsh", "lakers are 17-5, this is free", 15],
            ["kerckhoffkai", "lakers at home against the jazz is the safest bet on here", 12],
            ["hedrickhana", "1.28x is barely worth it", 9],
        ],
    },
    {
        question: "NFL: Rams at 49ers",
        category: "Other",
        outcomes: ["Rams", "49ers"],
        odds: [2.08, 1.92],
        closesAt: "2026-12-13T13:25:00-08:00",
        bets: [
            ["rieberriley", "Rams", 60],
            ["caden", "Rams", 50],
        ],
    },
    {
        question: "NFL: Cowboys at Rams",
        category: "Other",
        outcomes: ["Cowboys", "Rams"],
        odds: [2.7, 1.59],
        closesAt: "2026-12-20T13:25:00-08:00",
        comments: [["rieberriley", "rams at sofi, easy", 22]],
    },

    // campus
    {
        question: "Will the UCLA Store run out of blue books before finals?",
        category: "Campus",
        outcomes: ["Yes", "No"],
        odds: [2.5, 1.67],
        closesInHours: 3 * 24,
        bets: [["powellpat", "Yes", 30]],
        comments: [
            ["powellpat", "they ran out the day before my midterm last quarter", 16],
            ["boelterbea", "buy them now people", 4],
        ],
    },
    {
        question: "Will it rain on campus during finals week?",
        category: "Campus",
        outcomes: ["Yes", "No"],
        odds: [3.33, 1.43],
        closesInHours: 2 * 24,
        bets: [["westwoodwes", "No", 50]],
        comments: [["westwoodwes", "it's LA. no", 11]],
    },
];

export default markets;
