# Bản Đồ Đại Lý — Map Daily (localStorage)

App quản lý đại lý phân phối tỉnh Kiên Giang.

**Dữ liệu lưu trên máy** bằng `localStorage.getItem` / `localStorage.setItem` — không gọi Supabase, không REST, không upload ảnh.

Trang live: https://khoahuynh020997.github.io/mapdaily/

## Lưu trữ

| Dữ liệu | Key |
|---|---|
| Huyện | `kg_districts_data_v3` |
| Đại lý, doanh số ngày, nông dân, ảnh (data URL) | `kg_agents_data_v3` |
| Huyện đang chọn | `kg_current_district_v3` |
| Đã kích hoạt | `kg_bandodaily_activated_v1` |

- Lần đầu mở: seed 3 đại lý Hòn Đất (Thiên Quân, Thanh Trung, Cát Nông)
- Xóa cache trình duyệt / dữ liệu site sẽ mất dữ liệu — xuất Excel để sao lưu
- Ảnh được nén JPEG 3:4 rồi lưu data URL, không upload mạng

## Khác với bandodaily

Repo nguồn `bandodaily` **không bị chỉnh sửa**. Bản này chỉ đổi lớp lưu trữ sang Local Storage.
