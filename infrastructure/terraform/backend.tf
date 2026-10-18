terraform {
  backend "local" {
    path          = "/mnt/tfstate/homelab/terraform.tfstate"
    workspace_dir = "/mnt/tfstate/homelab/workspaces"
  }
}