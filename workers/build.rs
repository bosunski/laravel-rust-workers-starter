fn main() -> Result<(), Box<dyn std::error::Error>> {
    println!("cargo::rerun-if-changed=../resources/views");
    laravel_workers::vite_build::starter()
}
