-- Fictional display labels for the demo accounts (used only by officer pickers).
update private.demo_accounts d set label = v.label
from (values
  ('guru.bk@asg-demo.example', 'Guru BK Demo'),
  ('independen@asg-demo.example', 'Petugas Independen Demo'),
  ('pemerintah.petugas@asg-demo.example', 'Petugas Pemerintah Demo'),
  ('pemerintah.supervisor@asg-demo.example', 'Supervisor Pemerintah Demo')
) v(email, label)
join auth.users u on u.email = v.email
where d.user_id = u.id;
