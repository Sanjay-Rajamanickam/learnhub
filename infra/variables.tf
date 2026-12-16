variable "region" {
  default = "ap-south-1" # our region
}
variable "team" {
  default = "p21" # Team name
}
variable "suffix" {
  default = "868859238853" # our lab ID
}
variable "instance_type" {
  default = "t3.micro"
}
variable "key_name" {
  default = null 
}
variable "my_ip_cidr" {
  default = "103.178.166.120/32" # My IP
}