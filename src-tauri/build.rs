use flate2::write::GzEncoder;
use flate2::Compression;
use std::env;
use std::fs::File;
use std::path::{Path, PathBuf};

const CORE_PARTS: [&str; 10] = ["dist", "src", "packages", "scripts", "package.json", "package-lock.json", "docker-compose.yml", "nest-cli.json", "tsconfig.json", "tsconfig.build.json"];

fn core_source() -> PathBuf {
    if let Ok(path) = env::var("SHELLY_CORE_SOURCE") {
        return PathBuf::from(path);
    }
    let backend = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../shelly-backend");
    let release = backend.join("release/core");
    println!("cargo:rerun-if-changed={}", release.display());
    if release.join("dist/main.js").is_file() { release } else { backend }
}

fn pack_core() {
    println!("cargo:rerun-if-env-changed=SHELLY_CORE_SOURCE");
    let source = core_source();
    let target = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR")).join("core.tar.gz");
    let file = File::create(&target).expect("core archive");
    let mut archive = tar::Builder::new(GzEncoder::new(file, Compression::best()));
    archive.mode(tar::HeaderMode::Deterministic);
    archive.follow_symlinks(false);
    if source.join("package.json").is_file() {
        for part in CORE_PARTS {
            let path = source.join(part);
            println!("cargo:rerun-if-changed={}", path.display());
            if path.is_dir() {
                archive.append_dir_all(part, &path).expect("core folder");
            } else if path.is_file() {
                archive.append_path_with_name(&path, part).expect("core file");
            }
        }
    } else {
        println!("cargo:warning=the Shelly core was not found at {}, set SHELLY_CORE_SOURCE; installing from the app will not work", source.display());
    }
    archive.into_inner().expect("core archive").finish().expect("core archive");
}

fn main() {
    pack_core();
    tauri_build::build()
}