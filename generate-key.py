import os
import subprocess

ssh_dir = r"C:\Users\zaomi\.ssh"
os.makedirs(ssh_dir, exist_ok=True)

result = subprocess.run(
    ["ssh-keygen", "-t", "ed25519", "-C", "zaomi8@users.noreply.github.com", 
     "-f", os.path.join(ssh_dir, "id_ed25519"), "-N", ""],
    capture_output=True, text=True, check=False
)

print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)
print("Return code:", result.returncode)

if result.returncode == 0:
    pub_key_path = os.path.join(ssh_dir, "id_ed25519.pub")
    with open(pub_key_path, "r") as f:
        print("\nPublic key content:")
        print(f.read())
