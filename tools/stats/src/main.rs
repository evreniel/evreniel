mod github;
mod svg;

use std::env;
use std::fs;
use std::path::PathBuf;
use std::process::Command;

fn token() -> Result<String, Box<dyn std::error::Error>> {
    if let Ok(value) = env::var("GITHUB_TOKEN")
        && !value.trim().is_empty()
    {
        return Ok(value);
    }
    let output = Command::new("gh").args(["auth", "token"]).output()?;
    if !output.status.success() {
        return Err("set GITHUB_TOKEN or authenticate gh".into());
    }
    Ok(String::from_utf8(output.stdout)?.trim().to_string())
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let stats = github::fetch(&token()?)?;
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
    fs::write(root.join("assets/stats.svg"), svg::render(&stats))?;
    println!("wrote assets/stats.svg");
    Ok(())
}
