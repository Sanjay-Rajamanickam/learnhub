output "website_url" {
  value = "http://${aws_instance.web.public_ip}"
}
output "instance_id" {
  value = aws_instance.web.id
}
output "bucket_names" {
  value = { for k, b in aws_s3_bucket.b : k => b.bucket }
}