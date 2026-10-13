# Additive extension: VM 200 and the shared Ubuntu image remain in main.tf.
locals {
  k3s_nodes = {
    "k3s-control-01" = {
      vm_id     = 201
      cores     = 2
      memory_mb = 4096
    }
    "k3s-worker-01" = {
      vm_id     = 202
      cores     = 4
      memory_mb = 8192
    }
  }
}

resource "proxmox_virtual_environment_vm" "k3s" {
  for_each = local.k3s_nodes

  name       = each.key
  node_name  = "home-lab"
  vm_id      = each.value.vm_id
  started    = true
  boot_order = ["virtio0"]

  cpu {
    cores = each.value.cores
  }

  memory {
    dedicated = each.value.memory_mb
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
      username = "ubuntu"
      keys     = [trimspace(file(pathexpand("~/.ssh/id_rsa.pub")))]
    }
  }

  # Expose the agent channel now; Ansible installs the guest software later.
  # v0.112.0: skip agent IP polling during refresh and apply.
  agent {
    enabled = true
    wait_for_ip {
      disabled = true
    }
  }

  lifecycle {
    prevent_destroy = true
  }
}

# IP outputs are intentionally omitted while guest-agent polling is disabled.
output "k3s_nodes" {
  description = "VM IDs and MAC addresses for router DHCP reservations."
  value = {
    for name, vm in proxmox_virtual_environment_vm.k3s : name => {
      vm_id       = vm.vm_id
      mac_address = vm.network_device[0].mac_address
    }
  }
}
