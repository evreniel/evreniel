use serde_json::{Value, json};
use std::collections::BTreeMap;

const LOGIN: &str = "evreniel";
const START_YEAR: u32 = 2023;
const QUERY: &str = r#"query {
  user(login: "evreniel") {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoriesWithContributedCommits
      contributionCalendar {
        weeks { contributionDays { date } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes { stargazers { totalCount } }
    }
  }
}"#;

pub struct Stats {
    pub total: u32,
    pub current_streak: u32,
    pub longest_streak: u32,
    pub stars: u32,
    pub commits: u32,
    pub pull_requests: u32,
    pub issues: u32,
    pub contributed: u32,
    pub repos: u32,
    pub since: u32,
}

pub fn fetch(token: &str) -> Result<Stats, Box<dyn std::error::Error>> {
    let response: Value = ureq::post("https://api.github.com/graphql")
        .set("Authorization", &format!("Bearer {token}"))
        .set("Content-Type", "application/json")
        .send_json(json!({ "query": QUERY }))?
        .into_json()?;
    if let Some(errors) = response.get("errors") {
        return Err(format!("GraphQL errors: {errors}").into());
    }

    let user = &response["data"]["user"];
    let collection = &user["contributionsCollection"];
    let today = collection["contributionCalendar"]["weeks"]
        .as_array()
        .and_then(|weeks| weeks.last())
        .and_then(|week| week["contributionDays"].as_array())
        .and_then(|days| days.last())
        .and_then(|day| day["date"].as_str())
        .ok_or("missing contribution calendar")?
        .to_string();
    let current_year: u32 = today[..4].parse()?;

    let mut days = BTreeMap::new();
    for year in START_YEAR..=current_year {
        let url = format!("https://github-contributions-api.jogruber.de/v4/{LOGIN}?y={year}");
        let payload: Value = ureq::get(&url).call()?.into_json()?;
        if let Some(items) = payload["contributions"].as_array() {
            for item in items {
                if let (Some(date), Some(count)) = (item["date"].as_str(), item["count"].as_u64())
                    && date <= today.as_str()
                {
                    days.insert(date.to_string(), count as u32);
                }
            }
        }
    }

    let total = days.values().sum();
    let mut streak_days: Vec<u32> = days.values().copied().collect();
    if streak_days.last() == Some(&0) {
        streak_days.pop();
    }
    let current_streak = streak_days
        .iter()
        .rev()
        .take_while(|count| **count > 0)
        .count() as u32;
    let mut longest_streak = 0;
    let mut run = 0;
    for count in days.values() {
        run = if *count > 0 { run + 1 } else { 0 };
        longest_streak = longest_streak.max(run);
    }

    let stars = user["repositories"]["nodes"]
        .as_array()
        .map(|nodes| {
            nodes
                .iter()
                .map(|node| node["stargazers"]["totalCount"].as_u64().unwrap_or(0) as u32)
                .sum()
        })
        .unwrap_or(0);

    Ok(Stats {
        total,
        current_streak,
        longest_streak,
        stars,
        commits: number(collection, "totalCommitContributions"),
        pull_requests: number(collection, "totalPullRequestContributions"),
        issues: number(collection, "totalIssueContributions"),
        contributed: number(collection, "totalRepositoriesWithContributedCommits"),
        repos: user["repositories"]["totalCount"].as_u64().unwrap_or(0) as u32,
        since: START_YEAR,
    })
}

fn number(value: &Value, key: &str) -> u32 {
    value[key].as_u64().unwrap_or(0) as u32
}
