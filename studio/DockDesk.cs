// Dock Desk: a made-up Windows program to record and to run the bot against. Nothing in it is real.
// Build it with the compiler that comes with Windows: build_dock_desk.bat
// It has ordinary boxes, a list, a menu and a table, and an area it paints itself: that one tells Windows nothing about its buttons, so BDX has to
// find them by how they look. With a file named "studio" beside it, it writes where its parts are and which box is typed in, for the studio's mouse.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Text;
using System.Windows.Forms;

class Dock : Control
{
    public Rectangle Release = new Rectangle(24, 62, 170, 50), Light = new Rectangle(222, 72, 30, 30);
    public bool Released;

    public Dock() { DoubleBuffered = true; AccessibleRole = AccessibleRole.Pane; }

    static void Words(Graphics g, string words, RectangleF at, Color colour, float size, bool middle)
    {
        using (var font = new Font("Segoe UI Semibold", size))
        using (var brush = new SolidBrush(colour))
        using (var how = new StringFormat { Alignment = middle ? StringAlignment.Center : StringAlignment.Near, LineAlignment = StringAlignment.Center })
            g.DrawString(words, font, brush, at, how);
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Color.FromArgb(38, 46, 54));
        Words(g, "Loading dock", new RectangleF(22, 14, 300, 32), Color.White, 13, false);
        using (var orange = new SolidBrush(Color.FromArgb(240, 128, 44))) g.FillRectangle(orange, Release);
        Words(g, "RELEASE", Release, Color.White, 12, true);
        using (var light = new SolidBrush(Released ? Color.FromArgb(62, 200, 120) : Color.FromArgb(196, 72, 72))) g.FillEllipse(light, Light);
        Words(g, Released ? "On its way" : "Waiting at the dock", new RectangleF(268, 62, 260, 50), Color.FromArgb(200, 210, 218), 12, false);
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        if (!Release.Contains(e.Location)) return;
        DockDesk.Did("release");
        Released = true;
        Invalidate();
    }
}

class DockDesk : Form
{
    static readonly string Here = AppDomain.CurrentDomain.BaseDirectory;
    static readonly Font Usual = new Font("Segoe UI", 12f);
    readonly TextBox order = new TextBox { Name = "txtOrder", Location = new Point(32, 86), Width = 250, Font = Usual };
    readonly TextBox amount = new TextBox { Name = "txtQuantity", Location = new Point(32, 164), Width = 250, Font = Usual };
    readonly ComboBox site = new ComboBox { Name = "cboSite", Location = new Point(32, 242), Width = 250, DropDownStyle = ComboBoxStyle.DropDownList, Font = Usual };
    readonly CheckBox urgent = new CheckBox { Name = "chkUrgent", Text = "Urgent", Location = new Point(34, 292), Size = new Size(200, 34), Font = Usual };
    readonly Button add = new Button { Name = "btnAdd", Text = "Add order", Location = new Point(32, 342), Size = new Size(250, 46), Font = Usual, FlatStyle = FlatStyle.System };
    readonly DataGridView grid = new DataGridView { Name = "grdOrders", Location = new Point(326, 62), Size = new Size(620, 326), AllowUserToAddRows = false, ReadOnly = true, RowHeadersVisible = false,
        BackgroundColor = Color.White, BorderStyle = BorderStyle.FixedSingle, SelectionMode = DataGridViewSelectionMode.FullRowSelect, AllowUserToResizeRows = false };
    readonly Dock dock = new Dock { Name = "pnlDock", Location = new Point(32, 416), Size = new Size(914, 150) };
    readonly StatusStrip status = new StatusStrip();
    readonly MenuStrip menu = new MenuStrip { Font = new Font("Segoe UI", 11f) };

    public static void Did(string what)
    {
        if (File.Exists(Path.Combine(Here, "studio"))) File.AppendAllText(Path.Combine(Here, "did.txt"), what + "\n");
    }

    static Label Caption(string text, int y)
    {
        return new Label { Text = text, Location = new Point(30, y), Size = new Size(240, 24), Font = new Font("Segoe UI Semibold", 10.5f) };
    }

    ToolStripMenuItem Item(string text, Keys keys, Action act)
    {
        var item = new ToolStripMenuItem(text) { ShortcutKeys = keys, Name = "mnu" + text.Replace(" ", "") };
        item.Click += (s, e) => act();
        return item;
    }

    DockDesk()
    {
        Text = "Dock Desk";
        BackColor = Color.FromArgb(243, 243, 240);
        StartPosition = FormStartPosition.Manual;
        Location = new Point(36, 60);
        ClientSize = new Size(980, 600);
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;
        var file = new ToolStripMenuItem("File");
        file.DropDownItems.Add(Item("New order", Keys.Control | Keys.N, () => { Did("new order"); order.Clear(); amount.Clear(); urgent.Checked = false; order.Focus(); }));
        file.DropDownItems.Add(Item("Save", Keys.Control | Keys.S, () => { Did("save"); status.Items[0].Text = "Saved"; }));
        menu.Items.Add(file);
        status.Items.Add(new ToolStripStatusLabel("Ready") { Font = new Font("Segoe UI", 10f) });
        site.Items.AddRange(new object[] { "Harbor", "Mill", "Quarry" });
        grid.DefaultCellStyle.Font = Usual;
        grid.ColumnHeadersDefaultCellStyle.Font = new Font("Segoe UI Semibold", 10.5f);
        grid.ColumnHeadersHeight = 38;
        grid.RowTemplate.Height = 38;
        foreach (var name in new[] { "Order #", "Site", "Quantity", "Urgent" })
            grid.Columns.Add("col" + name.Replace(" #", ""), name);
        foreach (DataGridViewColumn column in grid.Columns) { column.Width = 153; column.SortMode = DataGridViewColumnSortMode.NotSortable; }
        grid.Rows.Add("QX-2001", "Mill", "12", "");
        grid.Rows.Add("QX-2002", "Quarry", "30", "Yes");
        grid.Rows.Add("QX-2003", "Harbor", "8", "");
        add.Click += (s, e) => { Did(string.Format("add {0} x {1} for {2}{3}", order.Text, amount.Text, site.Text, urgent.Checked ? ", urgent" : ""));
            grid.Rows.Insert(0, order.Text, site.Text, amount.Text, urgent.Checked ? "Yes" : ""); grid.ClearSelection(); grid.Rows[0].Selected = true; status.Items[0].Text = "Added"; };
        Controls.AddRange(new Control[] { Caption("Order number", 60), order, Caption("Quantity", 138), amount, Caption("Site", 216), site, urgent, add, grid, dock, status, menu });
        MainMenuStrip = menu;
        Shown += (s, e) => grid.ClearSelection();
        if (!File.Exists(Path.Combine(Here, "studio"))) return;
        foreach (TextBox box in new[] { order, amount }) { string was = ""; TextBox mine = box;
            mine.TextChanged += (s, e) => { if (was == "" && mine.Text != "") File.AppendAllText(Path.Combine(Here, "typed.txt"), mine.Name + "\n"); was = mine.Text; }; }
        var tick = new Timer { Interval = 150 };
        tick.Tick += (s, e) => TellWhere();
        tick.Start();
    }

    static void Tell(StringBuilder told, string name, Rectangle at)
    {
        told.AppendFormat("{0}\t{1}\t{2}\t{3}\t{4}\n", name, at.X, at.Y, at.Width, at.Height);
    }

    void TellWhere()
    {
        var told = new StringBuilder();
        Tell(told, "window", Bounds);
        foreach (Control c in Controls) if (c.Name != "") Tell(told, c.Name, c.RectangleToScreen(c.ClientRectangle));
        foreach (ToolStripMenuItem top in menu.Items)
        {
            Tell(told, "menu " + top.Text, menu.RectangleToScreen(top.Bounds));
            if (top.DropDown.Visible) foreach (ToolStripItem item in top.DropDownItems) Tell(told, "item " + item.Text, top.DropDown.RectangleToScreen(item.Bounds));
        }
        if (site.DroppedDown) for (int i = 0; i < site.Items.Count; i++)
            Tell(told, "site " + site.Items[i], new Rectangle(site.PointToScreen(new Point(2, site.Height + 1 + i * site.ItemHeight)), new Size(160, site.ItemHeight)));
        Tell(told, "release", dock.RectangleToScreen(dock.Release));
        told.Append("end\n");
        try { File.WriteAllText(Path.Combine(Here, "where.txt"), told.ToString()); } catch (IOException) { }
    }

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new DockDesk());
    }
}
