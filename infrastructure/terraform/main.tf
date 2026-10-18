
provider "proxmox" {
  endpoint = "https://192.168.0.155:8006/"
  insecure = true
}

# Download Ubuntu Server 24.04 cloud image
resource "proxmox_download_file" "ubuntu_image" {
  content_type = "import"
  datastore_id = "local"
  node_name    = "home-lab"

  url       = "https://cloud-images.ubuntu.com/noble/current/noble-server-cloudimg-amd64.img"
  file_name = "noble-server-cloudimg-amd64.qcow2"
  overwrite = false

  lifecycle {
    prevent_destroy = true
    ignore_changes  = [url]
  }
}

# Create Ubuntu virtual machine
# resource "proxmox_virtual_environment_vm" "ubuntu_test" {
#   name      = "ubuntu-test-01"
#   node_name = "home-lab"
#   vm_id     = 200
#
#   started         = true
#   stop_on_destroy = true
#   boot_order      = ["virtio0"]
#
#   cpu {
#     cores = 2
#   }
#
#   memory {
#     dedicated = 4096
#   }
#
#   disk {
#     datastore_id = "local-lvm"
#     import_from  = proxmox_download_file.ubuntu_image.id
#     interface    = "virtio0"
#     size         = 32
#     iothread     = true
#     discard      = "on"
#   }
#
#   network_device {
#     bridge = "vmbr0"
#   }
#
#   initialization {
#     datastore_id = "local-lvm"
#
#     ip_config {
#       ipv4 {
#         address = "dhcp"
#       }
#     }
#
#     user_account {
#       username = "ubuntu"
#       keys = [
#         trimspace(file(pathexpand("~/.ssh/id_rsa.pub")))
#       ]
#     }
#   }
#   agent {
#     enabled = true
#   }
# }

resource "proxmox_virtual_environment_vm" "db" {
  name      = "postgres-01"
  node_name = "home-lab"
  vm_id     = 300

  started         = true
  stop_on_destroy = true
  boot_order      = ["virtio0"]

  cpu {
    cores = 2
  }

  memory {
    dedicated = 4096
  }

  disk {
    datastore_id = "local-lvm"
    import_from  = proxmox_download_file.ubuntu_image.id
    interface    = "virtio0"
    size         = 32
    iothread     = true
    discard      = "on"
  }

  network_device {
    bridge = "vmbr0"
  }

  initialization {
    datastore_id = "local-lvm"

    ip_config {
      ipv4 {
        address = "dhcp"
      }
    }

    user_account {
      username = "db"
      keys = [
        trimspace(file(pathexpand("~/.ssh/id_rsa.pub")))
      ]
    }
  }
  agent {
    enabled = true
    wait_for_ip {
      disabled = true
    }
  }
}
