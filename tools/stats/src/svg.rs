use crate::github::Stats;
use std::fmt::Write;

const SANS: &str = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO: &str = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const STARS: [(u32, u32, f32, f32); 18] = [
    (90, 42, 1.2, 0.20),
    (142, 30, 1.0, 0.12),
    (252, 44, 1.4, 0.18),
    (318, 88, 1.0, 0.10),
    (70, 202, 1.2, 0.16),
    (238, 214, 1.0, 0.10),
    (330, 172, 1.4, 0.14),
    (438, 32, 1.0, 0.12),
    (524, 214, 1.2, 0.14),
    (612, 30, 1.0, 0.10),
    (720, 214, 1.2, 0.14),
    (836, 32, 1.0, 0.12),
    (948, 214, 1.0, 0.10),
    (1042, 40, 1.4, 0.16),
    (1124, 210, 1.0, 0.12),
    (1160, 56, 1.0, 0.08),
    (36, 112, 1.0, 0.10),
    (1160, 176, 1.0, 0.10),
];

pub fn render(stats: &Stats) -> String {
    let mut out = String::new();
    out.push_str(r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 240" width="1200" height="240" role="img" aria-labelledby="stats-title stats-desc">"##);
    out.push_str(r##"<title id="stats-title">GitHub statistics</title>"##);
    out.push_str(r##"<desc id="stats-desc">Monochrome panel with total contributions, streaks, stars, commits, pull requests, issues, contributed repositories, and public repository count.</desc>"##);
    out.push_str(r##"<rect x="0.5" y="0.5" width="1199" height="239" rx="18" fill="#0A0A0A" stroke="#232323"/>"##);

    for (x, y, radius, opacity) in STARS {
        let _ = write!(
            out,
            r##"<circle cx="{x}" cy="{y}" r="{radius}" fill="#FFFFFF" opacity="{opacity}"/>"##
        );
    }

    out.push_str(r##"<circle cx="160" cy="128" r="104" fill="none" stroke="#2A2A2A" stroke-width="1" stroke-dasharray="1 7"/>"##);
    out.push_str(r##"<circle cx="160" cy="24" r="2.5" fill="#FFFFFF" opacity="0.7"/>"##);

    let _ = write!(
        out,
        r##"<text x="1152" y="30" font-family="{SANS}" font-size="9" letter-spacing="2" text-anchor="end" fill="#555555">GITHUB STATISTICS</text>"##
    );
    let _ = write!(
        out,
        r##"<text x="48" y="64" font-family="{SANS}" font-size="10" letter-spacing="2.5" fill="#888888">CONTRIBUTIONS</text>"##
    );
    let _ = write!(
        out,
        r##"<text x="44" y="150" font-family="{MONO}" font-size="76" font-weight="600" fill="#FFFFFF">{}</text>"##,
        comma(stats.total)
    );
    let _ = write!(
        out,
        r##"<text x="48" y="184" font-family="{SANS}" font-size="10" letter-spacing="1.5" fill="#555555">SINCE {}</text>"##,
        stats.since
    );

    out.push_str(r##"<line x1="376" y1="44" x2="376" y2="196" stroke="#232323"/>"##);
    out.push_str(r##"<line x1="400" y1="54" x2="1152" y2="54" stroke="#1F1F1F"/>"##);
    out.push_str(r##"<line x1="400" y1="128" x2="1152" y2="128" stroke="#1A1A1A"/>"##);
    out.push_str(r##"<line x1="400" y1="196" x2="1152" y2="196" stroke="#1F1F1F"/>"##);
    for x in [576, 764, 952] {
        let _ = write!(
            out,
            r##"<line x1="{x}" y1="54" x2="{x}" y2="196" stroke="#1A1A1A"/>"##
        );
    }

    for (index, (label, value)) in rows(stats).iter().enumerate() {
        let column = index % 4;
        let row = index / 4;
        let x = 400 + column * 188;
        let label_y = 80 + row * 74;
        let value_y = 112 + row * 74;
        let _ = write!(
            out,
            r##"<text x="{x}" y="{label_y}" font-family="{SANS}" font-size="9" letter-spacing="1.5" fill="#888888">{label}</text>"##
        );
        let _ = write!(
            out,
            r##"<text x="{x}" y="{value_y}" font-family="{MONO}" font-size="26" font-weight="600" fill="#FFFFFF">{}</text>"##,
            comma(*value)
        );
    }

    out.push_str("</svg>\n");
    out
}

fn rows(stats: &Stats) -> [(&'static str, u32); 8] {
    [
        ("CURRENT STREAK", stats.current_streak),
        ("LONGEST STREAK", stats.longest_streak),
        ("STARS", stats.stars),
        ("COMMITS (1Y)", stats.commits),
        ("PULL REQUESTS (1Y)", stats.pull_requests),
        ("ISSUES (1Y)", stats.issues),
        ("CONTRIBUTED TO (1Y)", stats.contributed),
        ("PUBLIC REPOS", stats.repos),
    ]
}

fn comma(value: u32) -> String {
    let digits = value.to_string();
    let mut out = String::with_capacity(digits.len() + digits.len() / 3);
    for (index, ch) in digits.chars().enumerate() {
        if index > 0 && (digits.len() - index).is_multiple_of(3) {
            out.push(',');
        }
        out.push(ch);
    }
    out
}
