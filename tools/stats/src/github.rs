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

    let (stars, repos) = fetch_repos()?;

    Ok(Stats {
        total,
        current_streak,
        longest_streak,
        stars,
        commits: number(collection, "totalCommitContributions"),
        pull_requests: number(collection, "totalPullRequestContributions"),
        issues: number(collection, "totalIssueContributions"),
        contributed: number(collection, "totalRepositoriesWithContributedCommits"),
        repos,
        since: START_YEAR,
    })
}

fn fetch_repos() -> Result<(u32, u32), Box<dyn std::error::Error>> {
    let payload: Value =
        ureq::get("https://api.github.com/users/evreniel/repos?per_page=100&type=owner")
            .set("Accept", "application/vnd.github+json")
            .set("User-Agent", "profile-stats")
            .call()?
            .into_json()?;
    let mut stars = 0;
    let mut repos = 0;
    if let Some(items) = payload.as_array() {
        for repo in items {
            if repo["fork"].as_bool() == Some(false) {
                stars += repo["stargazers_count"].as_u64().unwrap_or(0) as u32;
                repos += 1;
            }
        }
    }
    Ok((stars, repos))
}

fn number(value: &Value, key: &str) -> u32 {
    value[key].as_u64().unwrap_or(0) as u32
}
