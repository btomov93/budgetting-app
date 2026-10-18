# output "vm_ip" {
#   description = "IPv4 addresses of the ubuntu vm"
#   value       = proxmox_virtual_environment_vm.ubuntu_test.ipv4_addresses[1][0]
# }
output "k3s_ipv4_addresses" {
  description = "IPv4 addresses reported by each Kubernetes VM"

  value = {
    for name, vm in proxmox_virtual_environment_vm.k3s :
    name => vm.ipv4_addresses
  }
}