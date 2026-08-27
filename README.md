# Bản Đồ Đại Lý — Map Daily (localStorage)

App quản lý đại lý phân phối tỉnh Kiên Giang.

**Dữ liệu lưu trên máy** (Local Storage của trình duyệt) — không dùng Supabase / cloud.

Trang live: https://khoahuynh020997.github.io/mapdaily/

## Lưu trữ

- Huyện, đại lý, doanh số theo ngày, nông dân, ảnh (data URL) → `localStorage`
- Lần đầu mở: seed 3 đại lý Hòn Đất (Thiên Quân, Thanh Trung, Cát Nông)
- Xóa cache trình duyệt / dữ liệu site sẽ mất dữ liệu — xuất Excel để sao lưu

## Khác với bandodaily

Repo nguồn `bandodaily` **không bị chỉnh sửa**. Bản này chỉ đổi lớp lưu trữ sang Local Storage.
