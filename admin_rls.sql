-- BẬT RLS (Row Level Security) cho bảng profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 1. Cho phép mọi người dùng có thể ĐỌC thông tin public cơ bản của toàn bộ profiles
-- (Cần thiết cho tính năng Leaderboard và Multiplayer)
CREATE POLICY "Public profiles are viewable by everyone."
  ON public.profiles FOR SELECT
  USING ( true );

-- 2. Cho phép người dùng tự CẬP NHẬT profile của chính họ
CREATE POLICY "Users can insert their own profile."
  ON public.profiles FOR INSERT
  WITH CHECK ( auth.uid() = id );

CREATE POLICY "Users can update own profile."
  ON public.profiles FOR UPDATE
  USING ( auth.uid() = id );

-- 3. CHỈ CHO PHÉP ADMIN CẬP NHẬT ROLE CỦA NGƯỜI KHÁC
-- Đây là core security của trang Admin Portal
CREATE POLICY "Admins can update all profiles."
  ON public.profiles FOR UPDATE
  USING ( (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin' );

-- BẬT RLS cho bảng results
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;

-- 1. Cho phép mọi người dùng có thể ĐỌC mọi results (Leaderboard)
CREATE POLICY "Results are viewable by everyone."
  ON public.results FOR SELECT
  USING ( true );

-- 2. Cho phép user chèn result của bản thân
CREATE POLICY "Users can insert their own results."
  ON public.results FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

-- CHẠY LỆNH NÀY ĐỂ TỰ NÂNG CẤP TÀI KHOẢN CỦA ANH THÀNH ADMIN:
-- (Thay đổi email thành email anh đã đăng ký)
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'YOUR_EMAIL@example.com');
