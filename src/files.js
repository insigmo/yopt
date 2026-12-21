// Reads the file list TorrServer reports for a torrent: keeps video files and
// finds season and episode numbers in their names and folders.
var VIDEO_EXT = /\.(mkv|mp4|m4v|avi|ts|m2ts|mts|mov|wmv|webm|mpg|mpeg|flv|vob|3gp)$/i;
var NOT_EPISODE = { 264: 1, 265: 1, 480: 1, 576: 1, 720: 1, 1080: 1, 2160: 1 };

var Files = {
  episode: function (name) {
    var base = String(name).replace(/\.[^.]+$/, '');
    var m;
    if ((m = base.match(/s(\d{1,2})[ ._-]?e(\d{1,4})/i))) return { season: +m[1], episode: +m[2] };
    if ((m = base.match(/\b(\d{1,2})x(\d{2,3})\b/i))) return { season: +m[1], episode: +m[2] };
    if ((m = base.match(/(?:^|[^a-zа-я])(?:e|ep|episode|серия|эпизод)[ ._-]*(\d{1,4})/i)))
      return { season: 0, episode: +m[1] };
    if ((m = base.match(/(\d{1,4})[ ._-]*(?:серия|series)/i))) return { season: 0, episode: +m[1] };
    if ((m = base.match(/^\[?(\d{1,3})(?!\d)/))) return { season: 0, episode: +m[1] };
    var nums = base.match(/(?:^|[^\da-z])(\d{1,3})(?![\da-z])/gi) || [];
    for (var i = 0; i < nums.length; i++) {
      var n = parseInt(nums[i].replace(/\D/g, ''), 10);
      if (!NOT_EPISODE[n]) return { season: 0, episode: n };
    }
    return { season: 0, episode: 0 };
  },

  seasonFromPath: function (path) {
    var dirs = String(path).split(/[\\/]/).slice(0, -1);
    for (var i = dirs.length - 1; i >= 0; i--) {
      var m =
        dirs[i].match(/(?:season|сезон)[ ._-]*(\d{1,2})/i) ||
        dirs[i].match(/(\d{1,2})[ ._-]*(?:season|сезон)/i) ||
        dirs[i].match(/(?:^|[^a-z0-9])s(\d{1,2})(?![\de])/i);
      if (m) return +m[1];
    }
    return 0;
  },

  natural: function (a, b) {
    var ax = String(a).toLowerCase().match(/\d+|\D+/g) || [];
    var bx = String(b).toLowerCase().match(/\d+|\D+/g) || [];
    for (var i = 0; i < Math.min(ax.length, bx.length); i++) {
      if (ax[i] === bx[i]) continue;
      var an = /^\d/.test(ax[i]);
      var bn = /^\d/.test(bx[i]);
      if (an && bn) return parseInt(ax[i], 10) - parseInt(bx[i], 10);
      return ax[i] < bx[i] ? -1 : 1;
    }
    return ax.length - bx.length;
  },

  // stats: TorrServer file_stats [{id, path, length}].
  // fallbackSeason: the release's only season, when its name has one.
  videos: function (stats, fallbackSeason) {
    var list = (stats || [])
      .filter(function (f) {
        return VIDEO_EXT.test(f.path || '') && !/(?:^|[\\/._ -])sample(?:[\\/._ -]|$)/i.test(f.path);
      })
      .map(function (f) {
        var name = String(f.path).split(/[\\/]/).pop();
        var ep = Files.episode(name);
        return {
          id: f.id,
          path: f.path,
          name: name,
          size: f.length || 0,
          season: ep.season || Files.seasonFromPath(f.path) || fallbackSeason || 1,
          episode: ep.episode
        };
      });

    list.sort(function (a, b) {
      return a.season - b.season || Files.natural(a.path, b.path);
    });

    // Number by order inside a season where names carry no usable number
    // or the numbers repeat.
    var bySeason = {};
    list.forEach(function (f) {
      (bySeason[f.season] = bySeason[f.season] || []).push(f);
    });
    Object.keys(bySeason).forEach(function (s) {
      var group = bySeason[s];
      var seen = {};
      var bad = group.some(function (f) {
        if (!f.episode || seen[f.episode]) return true;
        seen[f.episode] = true;
        return false;
      });
      if (bad) group.forEach(function (f, i) {
        f.episode = i + 1;
      });
      else group.sort(function (a, b) {
        return a.episode - b.episode;
      });
    });

    return Object.keys(bySeason)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      })
      .reduce(function (acc, s) {
        return acc.concat(bySeason[s]);
      }, []);
  },

  seasons: function (videos) {
    var set = {};
    videos.forEach(function (v) {
      set[v.season] = true;
    });
    return Object.keys(set)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      });
  },

  largest: function (videos) {
    var best = null;
    videos.forEach(function (v) {
      if (!best || v.size > best.size) best = v;
    });
    return best;
  }
};
