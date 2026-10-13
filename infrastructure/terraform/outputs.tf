output "vm_ip" {
  description = "IPv4 addresses of the ubuntu vm"
  value       = proxmox_virtual_environment_vm.ubuntu_test.ipv4_addresses[1][0]
}